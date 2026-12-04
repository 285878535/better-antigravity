using System;
using System.Collections.Generic;
using System.Diagnostics;

namespace ObsidianPrism.WgcBridge;

/// <summary>
/// 宿主前台窗口与最小化锚点追踪器：
/// 解耦“最近外部用户前台（秒还焦点目标）”与“宿主最小化锚点（支持多窗 Antigravity 与冷启后升级锁定）”。
/// </summary>
internal sealed class HostForegroundTracker
{
    private readonly object _lock = new();
    private readonly string _configuredHostProcessName;
    private IntPtr _hostAnchorHwnd;
    private string _hostAnchorProcessName = string.Empty;
    private bool _hostAnchorLockedToHost;
    private IntPtr _lastExternalForegroundHwnd;
    private long _lastHostMinCheckTick;
    private bool _lastHostMinResult;

    public HostForegroundTracker(string? hostProcessName = null)
    {
        var clean = (hostProcessName ?? string.Empty).Trim();
        if (clean.EndsWith(".exe", StringComparison.OrdinalIgnoreCase)) clean = clean[..^4];
        _configuredHostProcessName = clean;
    }

    private bool IsPreferredHostProcess(string? procName)
    {
        if (string.IsNullOrEmpty(procName)) return false;
        if (!string.IsNullOrEmpty(_configuredHostProcessName))
        {
            return string.Equals(procName, _configuredHostProcessName, StringComparison.OrdinalIgnoreCase);
        }
        return procName.Equals("Antigravity", StringComparison.OrdinalIgnoreCase)
            || procName.StartsWith("Antigravity", StringComparison.OrdinalIgnoreCase);
    }

    private static IntPtr FindVisibleWindowByProcessName(string procName)
    {
        if (string.IsNullOrEmpty(procName)) return IntPtr.Zero;
        var hostPids = new HashSet<int>();
        try
        {
            foreach (var proc in Process.GetProcessesByName(procName))
            {
                try { hostPids.Add(proc.Id); }
                finally { proc.Dispose(); }
            }
        }
        catch { }
        if (hostPids.Count == 0) return IntPtr.Zero;
        IntPtr found = IntPtr.Zero;
        NativeInterop.EnumWindows((w, _) =>
        {
            if (!NativeInterop.IsWindowVisible(w) || NativeInterop.IsIconic(w)) return true;
            if (NativeInterop.GetWindowThreadProcessId(w, out var pid) == 0 || !hostPids.Contains((int)pid)) return true;
            if (NativeInterop.GetClientRect(w, out var rc) && (rc.Right - rc.Left) >= 64 && (rc.Bottom - rc.Top) >= 64)
            {
                found = w;
                return false;
            }
            return true;
        }, IntPtr.Zero);
        return found;
    }

    public void Capture(WindowManager wm)
    {
        var fg = NativeInterop.GetForegroundWindow();
        var validFg = wm.IsValidExternalForegroundCandidate(fg, expectedTitle: null, allowOverlappedDuringSwitch: true);
        var procName = validFg ? WindowManager.ReadProcessNameSafe(fg) : string.Empty;

        lock (_lock)
        {
            if (validFg) _lastExternalForegroundHwnd = fg;
            if (validFg && IsPreferredHostProcess(procName))
            {
                _hostAnchorHwnd = fg;
                _hostAnchorProcessName = procName;
                _hostAnchorLockedToHost = true;
                _lastHostMinResult = false;
                return;
            }

            if (_hostAnchorLockedToHost && _hostAnchorHwnd != IntPtr.Zero && NativeInterop.IsWindow(_hostAnchorHwnd))
            {
                return;
            }

            var targetProc = !string.IsNullOrEmpty(_configuredHostProcessName) ? _configuredHostProcessName : "Antigravity";
            var hostWin = FindVisibleWindowByProcessName(targetProc);
            if (hostWin != IntPtr.Zero)
            {
                _hostAnchorHwnd = hostWin;
                _hostAnchorProcessName = targetProc;
                _hostAnchorLockedToHost = true;
                _lastHostMinResult = false;
                return;
            }

            // 未传 --host-process 且宿主暂不可见时，仅临时记录外部窗口但不锁死（切回宿主即升级）
            if (string.IsNullOrEmpty(_configuredHostProcessName) && validFg
                && (_hostAnchorHwnd == IntPtr.Zero || !NativeInterop.IsWindow(_hostAnchorHwnd)))
            {
                _hostAnchorHwnd = fg;
                if (!string.IsNullOrEmpty(procName)) _hostAnchorProcessName = procName;
                _hostAnchorLockedToHost = false;
            }
        }
    }

    public void UpdateExternalForeground(WindowManager wm, IntPtr hwnd, string? expectedTitle, bool allowOverlappedDuringSwitch)
    {
        if (!wm.IsValidExternalForegroundCandidate(hwnd, expectedTitle, allowOverlappedDuringSwitch)) return;

        var procName = WindowManager.ReadProcessNameSafe(hwnd);
        lock (_lock)
        {
            _lastExternalForegroundHwnd = hwnd;
            if (IsPreferredHostProcess(procName))
            {
                _hostAnchorHwnd = hwnd;
                _hostAnchorProcessName = procName;
                _hostAnchorLockedToHost = true;
                _lastHostMinResult = false;
            }
            else if (!_hostAnchorLockedToHost && string.IsNullOrEmpty(_configuredHostProcessName)
                && !string.IsNullOrEmpty(procName) && string.Equals(procName, _hostAnchorProcessName, StringComparison.OrdinalIgnoreCase))
            {
                _hostAnchorHwnd = hwnd;
                _lastHostMinResult = false;
            }
        }
    }

    public bool IsHostMinimized()
    {
        IntPtr anchor;
        string anchorProc;
        bool lockedToHost;
        lock (_lock)
        {
            anchor = _hostAnchorHwnd;
            anchorProc = _hostAnchorProcessName;
            lockedToHost = _hostAnchorLockedToHost;
        }
        if (!lockedToHost && !string.IsNullOrEmpty(_configuredHostProcessName)) return false;
        if (anchor == IntPtr.Zero || !NativeInterop.IsWindow(anchor)) return false;
        if (!NativeInterop.IsIconic(anchor))
        {
            lock (_lock) { _lastHostMinResult = false; }
            return false;
        }
        if (string.IsNullOrEmpty(anchorProc)) return true;

        var now = Environment.TickCount64;
        lock (_lock)
        {
            if (now - _lastHostMinCheckTick < 200) return _lastHostMinResult;
            _lastHostMinCheckTick = now;
        }

        var activeSibling = FindVisibleWindowByProcessName(anchorProc);
        lock (_lock)
        {
            if (activeSibling != IntPtr.Zero)
            {
                _hostAnchorHwnd = activeSibling;
                _lastHostMinResult = false;
                return false;
            }
            _lastHostMinResult = true;
            return true;
        }
    }

    public void RestoreIfNeeded(WindowManager wm, IntPtr stolenHwnd, string? expectedTitle, bool allowOverlappedDuringSwitch)
    {
        IntPtr restoreTarget;
        IntPtr anchor;
        lock (_lock)
        {
            restoreTarget = _lastExternalForegroundHwnd;
            anchor = _hostAnchorHwnd;
        }

        if (restoreTarget == IntPtr.Zero || !NativeInterop.IsWindow(restoreTarget) || NativeInterop.IsIconic(restoreTarget))
        {
            restoreTarget = anchor;
        }
        if (restoreTarget == IntPtr.Zero || !NativeInterop.IsWindow(restoreTarget) || NativeInterop.IsIconic(restoreTarget)) return;

        var candidate = stolenHwnd != IntPtr.Zero ? stolenHwnd : NativeInterop.GetForegroundWindow();
        if (candidate == IntPtr.Zero || candidate == restoreTarget) return;
        if (!wm.IsCapturedOrSceneWindow(candidate, expectedTitle, allowOverlappedDuringSwitch)) return;

        NativeInterop.SetForegroundWindow(restoreTarget);
    }
}
