using System;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Threading.Tasks;

namespace ObsidianPrism.WgcBridge;

/// <summary>
/// 负责定位目标窗口、施放两段式零闪隐身锁（DeleteTab + 虚拟屏边缘 1px 交集 + WS_EX_TOOLWINDOW），以及异步透传鼠标移动坐标。
/// </summary>
internal sealed class WindowManager
{
    public IntPtr MainHwnd { get; private set; }
    public int TargetPid { get; private set; }
    private IntPtr _renderHwnd;
    private readonly int _width;
    private readonly int _height;
    private long _lastKeepAliveTick;
    private long _lastChildResolveTick;

    [DllImport("user32.dll")]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static extern bool ClientToScreen(IntPtr hWnd, ref NativeInterop.POINT lpPoint);

    [DllImport("user32.dll")]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static extern bool ScreenToClient(IntPtr hWnd, ref NativeInterop.POINT lpPoint);

    public WindowManager(int width, int height)
    {
        _width = width;
        _height = height;
    }

    public static (int EdgeX, int EdgeY) ComputeVirtualEdgePosition()
    {
        // 永远保持在主显示器屏内安全坐标 (0, 0)，确保任何分辨率与 DPI 下 HMONITOR 100% 满交集、DWM 永不断流
        return (0, 0);
    }

    public void BindWindow(IntPtr hwnd)
    {
        MainHwnd = hwnd;
        _renderHwnd = hwnd != IntPtr.Zero ? ResolveRenderChildHwnd(hwnd) : IntPtr.Zero;
        _lastChildResolveTick = Environment.TickCount64;
        TargetPid = hwnd != IntPtr.Zero && NativeInterop.GetWindowThreadProcessId(hwnd, out var pid) != 0 ? (int)pid : 0;
    }

    public bool IsTargetProcessAlive()
    {
        if (TargetPid <= 0) return false;
        try
        {
            using var proc = Process.GetProcessById(TargetPid);
            return !proc.HasExited;
        }
        catch
        {
            return false;
        }
    }

    public void RefreshRenderChild()
    {
        if (MainHwnd != IntPtr.Zero && NativeInterop.IsWindow(MainHwnd))
        {
            _renderHwnd = ResolveRenderChildHwnd(MainHwnd);
            _lastChildResolveTick = Environment.TickCount64;
        }
    }

    public async Task<IntPtr> WaitForTargetWindowAsync(
        string targetTitle,
        int timeoutMs,
        CancellationToken ct,
        WinEventWatcher? watcher = null)
    {
        var sw = Stopwatch.StartNew();
        while (!ct.IsCancellationRequested)
        {
            // 优先精确标题枚举（防旧观测或宽泛类名抢占）
            var found = FindMatchingWindow(targetTitle);
            if (found != IntPtr.Zero && IsTrustedTargetWindow(found, targetTitle, requireTitleMatch: true) && IsReadyTargetWindow(found))
            {
                BindWindow(found);
                return found;
            }

            var observed = watcher?.LastObservedHwnd ?? IntPtr.Zero;
            if (observed != IntPtr.Zero && IsTrustedTargetWindow(observed, targetTitle, requireTitleMatch: true) && IsReadyTargetWindow(observed))
            {
                BindWindow(observed);
                return observed;
            }

            var remaining = timeoutMs - (int)sw.ElapsedMilliseconds;
            if (remaining <= 0)
            {
                return IntPtr.Zero;
            }

            var stepMs = Math.Min(40, remaining);
            if (watcher is not null)
            {
                await watcher.WaitForObservedWindowAsync(stepMs, ct).ConfigureAwait(false);
            }
            else
            {
                await Task.Delay(stepMs, ct).ConfigureAwait(false);
            }
        }
        return IntPtr.Zero;
    }

    public bool IsTargetValid()
    {
        return MainHwnd != IntPtr.Zero && NativeInterop.IsWindow(MainHwnd);
    }

    public void EnsureBackgroundAlive()
    {
        var now = Environment.TickCount64;
        if (now - _lastKeepAliveTick < 1500) return;
        _lastKeepAliveTick = now;

        if (!IsTargetValid()) return;
        if (NativeInterop.IsIconic(MainHwnd))
        {
            NativeInterop.ShowWindow(MainHwnd, NativeInterop.SW_SHOWNOACTIVATE);
            ApplyPostCaptureStealth(MainHwnd);
        }
    }

    /// <summary>
    /// 捕获前零闪隐身锁：先 DeleteTab 消任务栏图标 + 无激活穿透 + WS_POPUP + 置底虚拟屏边缘 1px 交集坐标。
    /// 此时暂不叠加 WS_EX_TOOLWINDOW，确保 WGC CreateForWindow 稳定获取非 0x0 合成面。
    /// </summary>
    public void ApplyPreCaptureStealth(IntPtr hwnd = default, string? expectedTitle = null)
    {
        var target = hwnd != IntPtr.Zero ? hwnd : MainHwnd;
        if (target == IntPtr.Zero || !NativeInterop.IsWindow(target)) return;
        if (!string.IsNullOrWhiteSpace(expectedTitle) && !IsTrustedTargetWindow(target, expectedTitle, requireTitleMatch: true)) return;
        if (string.IsNullOrWhiteSpace(expectedTitle) && !IsWallpaperEngineProcess(target)) return;

        NativeInterop.TryDeleteTaskbarTab(target);

        if (NativeInterop.IsIconic(target))
        {
            NativeInterop.ShowWindow(target, NativeInterop.SW_SHOWNOACTIVATE);
        }

        var exStyle = NativeInterop.GetWindowLongPtr(target, NativeInterop.GWL_EXSTYLE).ToInt64();
        var nextExStyle = (exStyle & ~(NativeInterop.WS_EX_APPWINDOW | NativeInterop.WS_EX_TOOLWINDOW))
            | NativeInterop.WS_EX_NOACTIVATE
            | NativeInterop.WS_EX_TRANSPARENT;
        if (nextExStyle != exStyle)
        {
            NativeInterop.SetWindowLongPtr(target, NativeInterop.GWL_EXSTYLE, new IntPtr(nextExStyle));
        }

        ApplyBorderlessPopupStyle(target);
        PositionAtVirtualEdgeBottom(target);
    }

    /// <summary>
    /// CreateForWindow + StartCapture 成功后立刻补上 WS_EX_TOOLWINDOW（移出 Alt+Tab）并保活边缘置底。
    /// </summary>
    public void ApplyPostCaptureStealth(IntPtr hwnd = default, string? expectedTitle = null)
    {
        var target = hwnd != IntPtr.Zero ? hwnd : MainHwnd;
        if (target == IntPtr.Zero || !NativeInterop.IsWindow(target)) return;
        if (!string.IsNullOrWhiteSpace(expectedTitle) && !IsTrustedTargetWindow(target, expectedTitle, requireTitleMatch: true)) return;
        if (string.IsNullOrWhiteSpace(expectedTitle) && !IsWallpaperEngineProcess(target)) return;

        NativeInterop.TryDeleteTaskbarTab(target);

        if (NativeInterop.IsIconic(target))
        {
            NativeInterop.ShowWindow(target, NativeInterop.SW_SHOWNOACTIVATE);
        }

        var exStyle = NativeInterop.GetWindowLongPtr(target, NativeInterop.GWL_EXSTYLE).ToInt64();
        var nextExStyle = (exStyle & ~NativeInterop.WS_EX_APPWINDOW)
            | NativeInterop.WS_EX_TOOLWINDOW
            | NativeInterop.WS_EX_NOACTIVATE
            | NativeInterop.WS_EX_TRANSPARENT;
        if (nextExStyle != exStyle)
        {
            NativeInterop.SetWindowLongPtr(target, NativeInterop.GWL_EXSTYLE, new IntPtr(nextExStyle));
        }

        ApplyBorderlessPopupStyle(target);
        PositionAtVirtualEdgeBottom(target);
    }

    public void ApplyBackgroundWindowStyles()
    {
        ApplyPostCaptureStealth(MainHwnd);
    }

    public void CloseTargetWindowGracefully()
    {
        var target = MainHwnd;
        if (target == IntPtr.Zero || !NativeInterop.IsWindow(target)) return;
        try
        {
            var exStyle = NativeInterop.GetWindowLongPtr(target, NativeInterop.GWL_EXSTYLE).ToInt64();
            if ((exStyle & NativeInterop.WS_EX_TOOLWINDOW) != 0)
            {
                NativeInterop.SetWindowLongPtr(target, NativeInterop.GWL_EXSTYLE, new IntPtr(exStyle & ~NativeInterop.WS_EX_TOOLWINDOW));
            }
            NativeInterop.PostMessageW(target, NativeInterop.WM_CLOSE, IntPtr.Zero, IntPtr.Zero);
        }
        catch { }
    }

    public void ForwardMouseMove(double nx, double ny)
    {
        if (!IsTargetValid()) return;
        var now = Environment.TickCount64;
        if (_renderHwnd == IntPtr.Zero || !NativeInterop.IsWindow(_renderHwnd) || !NativeInterop.IsWindowVisible(_renderHwnd))
        {
            _renderHwnd = ResolveRenderChildHwnd(MainHwnd);
            _lastChildResolveTick = now;
        }
        else if (_renderHwnd == MainHwnd && now - _lastChildResolveTick >= 500)
        {
            _lastChildResolveTick = now;
            var child = ResolveRenderChildHwnd(MainHwnd);
            if (child != IntPtr.Zero && child != MainHwnd)
            {
                _renderHwnd = child;
            }
        }

        var target = _renderHwnd != IntPtr.Zero ? _renderHwnd : MainHwnd;
        if (!NativeInterop.GetClientRect(target, out var rect))
        {
            target = MainHwnd;
            if (!NativeInterop.GetClientRect(target, out rect)) return;
        }

        var cw = Math.Max(1, rect.Right - rect.Left);
        var ch = Math.Max(1, rect.Bottom - rect.Top);
        var clampedX = Math.Clamp(nx, 0.0, 1.0);
        var clampedY = Math.Clamp(ny, 0.0, 1.0);
        int px;
        int py;

        if (target != MainHwnd && NativeInterop.GetClientRect(MainHwnd, out var mainRect))
        {
            var mainW = Math.Max(1, mainRect.Right - mainRect.Left);
            var mainH = Math.Max(1, mainRect.Bottom - mainRect.Top);
            var pt = new NativeInterop.POINT
            {
                X = Math.Clamp((int)Math.Round(clampedX * (mainW - 1)), 0, mainW - 1),
                Y = Math.Clamp((int)Math.Round(clampedY * (mainH - 1)), 0, mainH - 1),
            };
            if (ClientToScreen(MainHwnd, ref pt) && ScreenToClient(target, ref pt))
            {
                px = Math.Clamp(pt.X, 0, cw - 1);
                py = Math.Clamp(pt.Y, 0, ch - 1);
            }
            else
            {
                px = Math.Clamp((int)Math.Round(clampedX * (cw - 1)), 0, cw - 1);
                py = Math.Clamp((int)Math.Round(clampedY * (ch - 1)), 0, ch - 1);
            }
        }
        else
        {
            px = Math.Clamp((int)Math.Round(clampedX * (cw - 1)), 0, cw - 1);
            py = Math.Clamp((int)Math.Round(clampedY * (ch - 1)), 0, ch - 1);
        }

        var lParam = new IntPtr(((py & 0xFFFF) << 16) | (px & 0xFFFF));
        NativeInterop.PostMessageW(target, NativeInterop.WM_MOUSEMOVE, IntPtr.Zero, lParam);
    }

    public static bool IsWallpaperEngineProcess(IntPtr hwnd)
    {
        if (hwnd == IntPtr.Zero || !NativeInterop.IsWindow(hwnd)) return false;
        if (NativeInterop.GetWindowThreadProcessId(hwnd, out var pid) == 0 || pid == 0) return false;
        if ((int)pid == Environment.ProcessId) return false;
        try
        {
            using var proc = Process.GetProcessById((int)pid);
            var name = proc.ProcessName ?? string.Empty;
            return name.Equals("wallpaper64", StringComparison.OrdinalIgnoreCase)
                || name.Equals("wallpaper32", StringComparison.OrdinalIgnoreCase)
                || name.Equals("wallpaper", StringComparison.OrdinalIgnoreCase)
                || name.Equals("ui32", StringComparison.OrdinalIgnoreCase)
                || name.StartsWith("wallpaper", StringComparison.OrdinalIgnoreCase);
        }
        catch
        {
            return false;
        }
    }

    public static bool IsTrustedTargetWindow(IntPtr hwnd, string targetTitle, bool requireTitleMatch = true)
    {
        if (hwnd == IntPtr.Zero || !NativeInterop.IsWindow(hwnd)) return false;
        if (string.IsNullOrWhiteSpace(targetTitle)) return false;
        if (!IsWallpaperEngineProcess(hwnd)) return false;

        var title = ReadWindowTitle(hwnd);
        if (!string.IsNullOrEmpty(title))
        {
            if (string.Equals(title, targetTitle, StringComparison.OrdinalIgnoreCase)
                || title.Contains(targetTitle, StringComparison.OrdinalIgnoreCase))
            {
                return true;
            }
        }
        if (requireTitleMatch) return false;

        var cls = ReadWindowClassName(hwnd);
        return string.Equals(cls, "WPEOverlappedWallpaper", StringComparison.OrdinalIgnoreCase)
            && !string.IsNullOrEmpty(title)
            && title.Contains(targetTitle, StringComparison.OrdinalIgnoreCase);
    }

    public static bool MatchesTargetWindow(IntPtr hwnd, string targetTitle)
    {
        return IsTrustedTargetWindow(hwnd, targetTitle, requireTitleMatch: true);
    }

    public static IntPtr FindMatchingWindow(string targetTitle)
    {
        if (string.IsNullOrWhiteSpace(targetTitle)) return IntPtr.Zero;
        IntPtr exactMatch = IntPtr.Zero;
        IntPtr containsMatch = IntPtr.Zero;

        NativeInterop.EnumWindows((hwnd, _) =>
        {
            if (!NativeInterop.IsWindowVisible(hwnd)) return true;
            var title = ReadWindowTitle(hwnd);
            if (string.IsNullOrEmpty(title)) return true;

            if (string.Equals(title, targetTitle, StringComparison.OrdinalIgnoreCase))
            {
                if (IsWallpaperEngineProcess(hwnd))
                {
                    exactMatch = hwnd;
                    return false;
                }
            }
            else if (containsMatch == IntPtr.Zero && title.Contains(targetTitle, StringComparison.OrdinalIgnoreCase))
            {
                if (IsWallpaperEngineProcess(hwnd))
                {
                    containsMatch = hwnd;
                }
            }
            return true;
        }, IntPtr.Zero);

        return exactMatch != IntPtr.Zero ? exactMatch : containsMatch;
    }

    public static bool IsReadyTargetWindow(IntPtr hwnd)
    {
        if (hwnd == IntPtr.Zero || !NativeInterop.IsWindow(hwnd) || !NativeInterop.IsWindowVisible(hwnd))
        {
            return false;
        }
        if (NativeInterop.IsIconic(hwnd))
        {
            NativeInterop.ShowWindow(hwnd, NativeInterop.SW_SHOWNOACTIVATE);
        }
        return NativeInterop.GetClientRect(hwnd, out var rect)
            && (rect.Right - rect.Left) >= 64
            && (rect.Bottom - rect.Top) >= 64;
    }

    private static void ApplyBorderlessPopupStyle(IntPtr hwnd)
    {
        var style = NativeInterop.GetWindowLongPtr(hwnd, NativeInterop.GWL_STYLE).ToInt64();
        var stripMask = NativeInterop.WS_CAPTION | NativeInterop.WS_THICKFRAME
            | NativeInterop.WS_MINIMIZEBOX | NativeInterop.WS_MAXIMIZEBOX | NativeInterop.WS_SYSMENU;
        var nextStyle = (style & ~stripMask) | NativeInterop.WS_POPUP;
        if (nextStyle != style)
        {
            NativeInterop.SetWindowLongPtr(hwnd, NativeInterop.GWL_STYLE, new IntPtr(nextStyle));
        }
    }

    private void PositionAtVirtualEdgeBottom(IntPtr hwnd)
    {
        var (edgeX, edgeY) = ComputeVirtualEdgePosition();
        // 绝不最小化或推到屏幕外：保持屏内 (0, 0) 与 HWND_BOTTOM 置底，确保任意分辨率下 DWM 离屏合成活跃且零闪烁
        NativeInterop.SetWindowPos(
            hwnd,
            NativeInterop.HWND_BOTTOM,
            edgeX,
            edgeY,
            _width,
            _height,
            NativeInterop.SWP_NOACTIVATE | NativeInterop.SWP_NOOWNERZORDER | NativeInterop.SWP_FRAMECHANGED | NativeInterop.SWP_SHOWWINDOW);
    }

    private static string ReadWindowTitle(IntPtr hwnd)
    {
        var len = NativeInterop.GetWindowTextLengthW(hwnd);
        if (len <= 0) return string.Empty;
        var sb = new StringBuilder(len + 1);
        NativeInterop.GetWindowTextW(hwnd, sb, sb.Capacity);
        return sb.ToString();
    }

    private static string ReadWindowClassName(IntPtr hwnd)
    {
        var sb = new StringBuilder(128);
        var n = NativeInterop.GetClassNameW(hwnd, sb, sb.Capacity);
        return n > 0 ? sb.ToString(0, n) : string.Empty;
    }

    private static IntPtr ResolveRenderChildHwnd(IntPtr parent)
    {
        IntPtr bestChild = IntPtr.Zero;
        long bestArea = 0;
        var bestIsDx11 = false;

        NativeInterop.EnumChildWindows(parent, (child, _) =>
        {
            if (!NativeInterop.IsWindowVisible(child)) return true;
            if (!NativeInterop.GetClientRect(child, out var rc)) return true;
            long area = Math.Max(0, rc.Right - rc.Left) * (long)Math.Max(0, rc.Bottom - rc.Top);
            if (area <= 0) return true;
            var isDx11 = string.Equals(ReadWindowClassName(child), "WPEDesktopDX11Window", StringComparison.OrdinalIgnoreCase);
            if ((isDx11 && !bestIsDx11 && area >= 64L * 64L) || (isDx11 == bestIsDx11 && area > bestArea))
            {
                bestArea = area;
                bestChild = child;
                bestIsDx11 = isDx11;
            }
            return true;
        }, IntPtr.Zero);

        return bestChild != IntPtr.Zero ? bestChild : parent;
    }
}
