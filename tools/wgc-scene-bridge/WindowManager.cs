using System;
using System.Diagnostics;
using System.Text;
using System.Threading;
using System.Threading.Tasks;

namespace ObsidianPrism.WgcBridge;

/// <summary>
/// 负责定位目标窗口、维持零遮挡无边框底层状态，以及异步透传鼠标移动坐标。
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

    public async Task<IntPtr> WaitForTargetWindowAsync(string targetTitle, int timeoutMs, CancellationToken ct)
    {
        var sw = Stopwatch.StartNew();
        while (!ct.IsCancellationRequested)
        {
            var found = FindMatchingWindow(targetTitle);
            if (found != IntPtr.Zero && NativeInterop.IsWindowVisible(found))
            {
                if (NativeInterop.IsIconic(found))
                {
                    NativeInterop.ShowWindow(found, NativeInterop.SW_SHOWNOACTIVATE);
                }
                if (NativeInterop.GetClientRect(found, out var rect)
                    && (rect.Right - rect.Left) > 0
                    && (rect.Bottom - rect.Top) > 0)
                {
                    MainHwnd = found;
                    _renderHwnd = ResolveRenderChildHwnd(found);
                    return found;
                }
            }
            if (sw.ElapsedMilliseconds >= timeoutMs)
            {
                return IntPtr.Zero;
            }
            await Task.Delay(120, ct).ConfigureAwait(false);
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
            ApplyBackgroundWindowStyles();
        }
    }

    public void ApplyBackgroundWindowStyles()
    {
        if (MainHwnd == IntPtr.Zero) return;

        if (NativeInterop.IsIconic(MainHwnd))
        {
            NativeInterop.ShowWindow(MainHwnd, NativeInterop.SW_SHOWNOACTIVATE);
        }

        var exStyle = NativeInterop.GetWindowLongPtr(MainHwnd, NativeInterop.GWL_EXSTYLE).ToInt64();
        var nextExStyle = (exStyle & ~NativeInterop.WS_EX_APPWINDOW)
            | NativeInterop.WS_EX_TOOLWINDOW
            | NativeInterop.WS_EX_NOACTIVATE;
        if (nextExStyle != exStyle)
        {
            NativeInterop.SetWindowLongPtr(MainHwnd, NativeInterop.GWL_EXSTYLE, new IntPtr(nextExStyle));
        }

        var style = NativeInterop.GetWindowLongPtr(MainHwnd, NativeInterop.GWL_STYLE).ToInt64();
        var stripMask = NativeInterop.WS_CAPTION | NativeInterop.WS_THICKFRAME
            | NativeInterop.WS_MINIMIZEBOX | NativeInterop.WS_MAXIMIZEBOX | NativeInterop.WS_SYSMENU;
        var nextStyle = (style & ~stripMask) | NativeInterop.WS_POPUP;
        if (nextStyle != style)
        {
            NativeInterop.SetWindowLongPtr(MainHwnd, NativeInterop.GWL_STYLE, new IntPtr(nextStyle));
        }

        // 绝不最小化或隐藏：固定为目标尺寸并置底 HWND_BOTTOM，保持 DWM 离屏合成面持续活跃
        NativeInterop.SetWindowPos(
            MainHwnd,
            NativeInterop.HWND_BOTTOM,
            0,
            0,
            _width,
            _height,
            NativeInterop.SWP_NOACTIVATE | NativeInterop.SWP_NOOWNERZORDER | NativeInterop.SWP_FRAMECHANGED | NativeInterop.SWP_SHOWWINDOW);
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

    private static IntPtr FindMatchingWindow(string targetTitle)
    {
        IntPtr exactMatch = IntPtr.Zero;
        IntPtr containsMatch = IntPtr.Zero;
        IntPtr fallbackPopout = IntPtr.Zero;

        NativeInterop.EnumWindows((hwnd, _) =>
        {
            if (!NativeInterop.IsWindowVisible(hwnd)) return true;
            var len = NativeInterop.GetWindowTextLengthW(hwnd);
            if (len <= 0) return true;

            var sb = new StringBuilder(len + 1);
            NativeInterop.GetWindowTextW(hwnd, sb, sb.Capacity);
            var title = sb.ToString();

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
            return true;
        }, IntPtr.Zero);

        if (exactMatch != IntPtr.Zero) return exactMatch;
        if (containsMatch != IntPtr.Zero) return containsMatch;
        return fallbackPopout;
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
