using System;
using System.Diagnostics;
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
    private IntPtr _renderHwnd;
    private readonly int _width;
    private readonly int _height;
    private long _lastKeepAliveTick;

    public WindowManager(int width, int height)
    {
        _width = width;
        _height = height;
    }

    public static (int EdgeX, int EdgeY) ComputeVirtualEdgePosition()
    {
        // 优先主屏右下角 1px 交集（避免异形多屏 VirtualScreen 包围盒外角落入无显示器空洞导致 DWM 停止合成）
        var sw = NativeInterop.GetSystemMetrics(NativeInterop.SM_CXSCREEN);
        var sh = NativeInterop.GetSystemMetrics(NativeInterop.SM_CYSCREEN);
        if (sw > 0 && sh > 0)
        {
            return (sw - 1, sh - 1);
        }

        var vx = NativeInterop.GetSystemMetrics(NativeInterop.SM_XVIRTUALSCREEN);
        var vy = NativeInterop.GetSystemMetrics(NativeInterop.SM_YVIRTUALSCREEN);
        var vw = NativeInterop.GetSystemMetrics(NativeInterop.SM_CXVIRTUALSCREEN);
        var vh = NativeInterop.GetSystemMetrics(NativeInterop.SM_CYVIRTUALSCREEN);
        if (vw <= 0) vw = 1920;
        if (vh <= 0) vh = 1080;
        return (vx + vw - 1, vy + vh - 1);
    }

    public void BindWindow(IntPtr hwnd)
    {
        MainHwnd = hwnd;
        _renderHwnd = hwnd != IntPtr.Zero ? ResolveRenderChildHwnd(hwnd) : IntPtr.Zero;
    }

    public void RefreshRenderChild()
    {
        if (MainHwnd != IntPtr.Zero && NativeInterop.IsWindow(MainHwnd))
        {
            _renderHwnd = ResolveRenderChildHwnd(MainHwnd);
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
            var observed = watcher?.LastObservedHwnd ?? IntPtr.Zero;
            if (observed != IntPtr.Zero && IsReadyTargetWindow(observed))
            {
                BindWindow(observed);
                return observed;
            }

            var found = FindMatchingWindow(targetTitle);
            if (found != IntPtr.Zero && IsReadyTargetWindow(found))
            {
                BindWindow(found);
                return found;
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
    public void ApplyPreCaptureStealth(IntPtr hwnd = default)
    {
        var target = hwnd != IntPtr.Zero ? hwnd : MainHwnd;
        if (target == IntPtr.Zero || !NativeInterop.IsWindow(target)) return;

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
    public void ApplyPostCaptureStealth(IntPtr hwnd = default)
    {
        var target = hwnd != IntPtr.Zero ? hwnd : MainHwnd;
        if (target == IntPtr.Zero || !NativeInterop.IsWindow(target)) return;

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

    public void ForwardMouseMove(double nx, double ny)
    {
        if (!IsTargetValid()) return;
        if (_renderHwnd == IntPtr.Zero || !NativeInterop.IsWindow(_renderHwnd))
        {
            _renderHwnd = ResolveRenderChildHwnd(MainHwnd);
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
        var px = Math.Clamp((int)Math.Round(clampedX * (cw - 1)), 0, cw - 1);
        var py = Math.Clamp((int)Math.Round(clampedY * (ch - 1)), 0, ch - 1);
        var lParam = new IntPtr(((py & 0xFFFF) << 16) | (px & 0xFFFF));
        NativeInterop.PostMessageW(target, NativeInterop.WM_MOUSEMOVE, IntPtr.Zero, lParam);
    }

    public static bool MatchesTargetWindow(IntPtr hwnd, string targetTitle)
    {
        if (hwnd == IntPtr.Zero || !NativeInterop.IsWindow(hwnd)) return false;

        var title = ReadWindowTitle(hwnd);
        if (!string.IsNullOrEmpty(title))
        {
            if (string.Equals(title, targetTitle, StringComparison.OrdinalIgnoreCase)
                || title.Contains(targetTitle, StringComparison.OrdinalIgnoreCase)
                || title.Contains("Wallpaper Pop-out", StringComparison.OrdinalIgnoreCase))
            {
                return true;
            }
        }

        var cls = ReadWindowClassName(hwnd);
        return string.Equals(cls, "WPEOverlappedWallpaper", StringComparison.OrdinalIgnoreCase);
    }

    public static IntPtr FindMatchingWindow(string targetTitle)
    {
        IntPtr exactMatch = IntPtr.Zero;
        IntPtr containsMatch = IntPtr.Zero;
        IntPtr classMatch = IntPtr.Zero;
        IntPtr fallbackPopout = IntPtr.Zero;

        NativeInterop.EnumWindows((hwnd, _) =>
        {
            if (!NativeInterop.IsWindowVisible(hwnd)) return true;
            var title = ReadWindowTitle(hwnd);
            if (!string.IsNullOrEmpty(title))
            {
                if (string.Equals(title, targetTitle, StringComparison.OrdinalIgnoreCase))
                {
                    exactMatch = hwnd;
                    return false;
                }
                if (containsMatch == IntPtr.Zero && title.Contains(targetTitle, StringComparison.OrdinalIgnoreCase))
                {
                    containsMatch = hwnd;
                }
                if (fallbackPopout == IntPtr.Zero && title.Contains("Wallpaper Pop-out", StringComparison.OrdinalIgnoreCase))
                {
                    fallbackPopout = hwnd;
                }
            }
            if (classMatch == IntPtr.Zero)
            {
                var cls = ReadWindowClassName(hwnd);
                if (string.Equals(cls, "WPEOverlappedWallpaper", StringComparison.OrdinalIgnoreCase))
                {
                    classMatch = hwnd;
                }
            }
            return true;
        }, IntPtr.Zero);

        if (exactMatch != IntPtr.Zero) return exactMatch;
        if (containsMatch != IntPtr.Zero) return containsMatch;
        if (classMatch != IntPtr.Zero) return classMatch;
        return fallbackPopout;
    }

    private static bool IsReadyTargetWindow(IntPtr hwnd)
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
            && (rect.Right - rect.Left) > 0
            && (rect.Bottom - rect.Top) > 0;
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
        // 绝不最小化或隐藏：固定为目标尺寸并置底于虚拟屏边缘 1px 交集坐标，保持 DWM 离屏合成面活跃且零闪烁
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

        NativeInterop.EnumChildWindows(parent, (child, _) =>
        {
            if (!NativeInterop.IsWindowVisible(child)) return true;
            if (!NativeInterop.GetClientRect(child, out var rc)) return true;
            long area = Math.Max(0, rc.Right - rc.Left) * (long)Math.Max(0, rc.Bottom - rc.Top);
            if (area > bestArea)
            {
                bestArea = area;
                bestChild = child;
            }
            return true;
        }, IntPtr.Zero);

        return bestChild != IntPtr.Zero ? bestChild : parent;
    }
}
