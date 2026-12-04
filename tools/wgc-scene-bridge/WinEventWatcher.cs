using System;
using System.Threading;
using System.Threading.Tasks;

namespace ObsidianPrism.WgcBridge;

/// <summary>
/// 基于公开 Win32 SetWinEventHook(OUTOFCONTEXT | SKIPOWNPROCESS) 的零注入 STA 窗口事件监听器。
/// 以 1-10ms 延迟捕获目标场景窗口的新建/显示并立即移除任务栏图标。
/// </summary>
internal sealed class WinEventWatcher : IDisposable
{
    private const uint WM_APP_REHOOK = 0x8001;

    private readonly object _sync = new();
    private readonly ManualResetEventSlim _started = new(false);
    private readonly ManualResetEventSlim _exited = new(false);
    private NativeInterop.WinEventDelegate? _hookCallback;
    private Thread? _staThread;
    private uint _staThreadId;
    private uint _targetProcessId;
    private IntPtr _hookHandle;
    private volatile string _targetTitle;
    private IntPtr _lastObservedHwnd;
    private long _lastObservedTick;
    private TaskCompletionSource<IntPtr>? _pendingWaiter;
    private bool _disposed;

    public event Action<IntPtr, uint>? TargetWindowObserved;

    public WinEventWatcher(string targetTitle, uint targetProcessId = 0)
    {
        _targetTitle = targetTitle;
        _targetProcessId = targetProcessId;
    }

    public void UpdateTargetTitle(string targetTitle)
    {
        if (!string.IsNullOrWhiteSpace(targetTitle))
        {
            _targetTitle = targetTitle.Trim();
        }
    }

    public void UpdateTargetProcessId(uint processId)
    {
        uint tid;
        lock (_sync)
        {
            if (_disposed || _targetProcessId == processId) return;
            _targetProcessId = processId;
            tid = _staThreadId;
        }
        if (tid != 0)
        {
            NativeInterop.PostThreadMessageW(tid, WM_APP_REHOOK, IntPtr.Zero, IntPtr.Zero);
        }
    }

    public IntPtr LastObservedHwnd
    {
        get { lock (_sync) return _lastObservedHwnd; }
    }

    public long LastObservedTick
    {
        get { lock (_sync) return _lastObservedTick; }
    }

    public void Start()
    {
        lock (_sync)
        {
            if (_disposed || _staThread is not null) return;
            _staThread = new Thread(RunStaMessageLoop)
            {
                Name = "WgcWinEventSta",
                IsBackground = true
            };
            _staThread.SetApartmentState(ApartmentState.STA);
            _staThread.Start();
        }
        _started.Wait(1000);
    }

    public void ResetObservation()
    {
        lock (_sync)
        {
            _lastObservedHwnd = IntPtr.Zero;
            _lastObservedTick = 0;
        }
    }

    public async Task<IntPtr> WaitForObservedWindowAsync(int timeoutMs, CancellationToken ct)
    {
        TaskCompletionSource<IntPtr> tcs;
        lock (_sync)
        {
            if (_lastObservedHwnd != IntPtr.Zero && WindowManager.IsTrustedTargetWindow(_lastObservedHwnd, _targetTitle, requireTitleMatch: true))
            {
                return _lastObservedHwnd;
            }
            _lastObservedHwnd = IntPtr.Zero;
            _pendingWaiter = new TaskCompletionSource<IntPtr>(TaskCreationOptions.RunContinuationsAsynchronously);
            tcs = _pendingWaiter;
        }

        using var timeoutCts = CancellationTokenSource.CreateLinkedTokenSource(ct);
        timeoutCts.CancelAfter(Math.Max(10, timeoutMs));
        using var reg = timeoutCts.Token.Register(() => tcs.TrySetResult(IntPtr.Zero));
        return await tcs.Task.ConfigureAwait(false);
    }

    private void ReinstallHookOnStaThread()
    {
        if (_hookHandle != IntPtr.Zero)
        {
            NativeInterop.UnhookWinEvent(_hookHandle);
            _hookHandle = IntPtr.Zero;
        }

        uint targetPid;
        lock (_sync)
        {
            if (_disposed) return;
            targetPid = _targetProcessId;
        }

        if (_hookCallback is null) return;
        var idProcess = targetPid > 0 ? targetPid : 0u;
        _hookHandle = NativeInterop.SetWinEventHook(
            NativeInterop.EVENT_OBJECT_CREATE,
            NativeInterop.EVENT_OBJECT_SHOW,
            IntPtr.Zero,
            _hookCallback,
            idProcess,
            0,
            NativeInterop.WINEVENT_OUTOFCONTEXT | NativeInterop.WINEVENT_SKIPOWNPROCESS);
    }

    private void RunStaMessageLoop()
    {
        var coHr = NativeInterop.CoInitializeEx(IntPtr.Zero, NativeInterop.COINIT_APARTMENTTHREADED);
        var needUninit = coHr == 0 || coHr == 1;
        _hookCallback = OnWinEvent;

        try
        {
            // 先显式强制创建 Win32 消息队列，再发布 _staThreadId，保证随后 PostThreadMessageW(WM_APP_REHOOK / WM_QUIT) 必成功
            NativeInterop.PeekMessageW(out _, IntPtr.Zero, 0, 0, NativeInterop.PM_NOREMOVE);

            var currentTid = NativeInterop.GetCurrentThreadId();
            lock (_sync)
            {
                _staThreadId = currentTid;
            }

            ReinstallHookOnStaThread();
            _started.Set();

            while (!_disposed)
            {
                var ret = NativeInterop.GetMessageW(out var msg, IntPtr.Zero, 0, 0);
                if (ret <= 0) break;
                if (msg.hwnd == IntPtr.Zero && msg.message == WM_APP_REHOOK)
                {
                    ReinstallHookOnStaThread();
                    continue;
                }
                NativeInterop.TranslateMessage(ref msg);
                NativeInterop.DispatchMessageW(ref msg);
            }
        }
        catch
        {
            _started.Set();
        }
        finally
        {
            if (_hookHandle != IntPtr.Zero)
            {
                NativeInterop.UnhookWinEvent(_hookHandle);
                _hookHandle = IntPtr.Zero;
            }
            if (needUninit)
            {
                NativeInterop.CoUninitialize();
            }
            _exited.Set();
        }
    }

    private void OnWinEvent(
        IntPtr hWinEventHook,
        uint eventType,
        IntPtr hwnd,
        int idObject,
        int idChild,
        uint dwEventThread,
        uint dwmsEventTime)
    {
        if (_disposed || hwnd == IntPtr.Zero) return;
        if (idObject != NativeInterop.OBJID_WINDOW || idChild != 0) return;
        if (eventType != NativeInterop.EVENT_OBJECT_CREATE && eventType != NativeInterop.EVENT_OBJECT_SHOW) return;

        var title = _targetTitle;
        if (!WindowManager.IsTrustedTargetWindow(hwnd, title, requireTitleMatch: true)) return;

        // 1-10ms 零延迟先消任务栏图标，防止闪现（仅对已验证属于 WE 且匹配当前隔离标题的窗口）
        if (_disposed || !WindowManager.IsTrustedTargetWindow(hwnd, _targetTitle, requireTitleMatch: true)) return;
        NativeInterop.TryDeleteTaskbarTab(hwnd);

        TaskCompletionSource<IntPtr>? waiter;
        lock (_sync)
        {
            _lastObservedHwnd = hwnd;
            _lastObservedTick = Environment.TickCount64;
            waiter = _pendingWaiter;
            _pendingWaiter = null;
        }
        waiter?.TrySetResult(hwnd);

        try
        {
            TargetWindowObserved?.Invoke(hwnd, eventType);
        }
        catch
        {
            // 回调异常不得影响 WinEvent STA 消息循环
        }
    }

    public void Dispose()
    {
        uint tid;
        Thread? thread;
        TaskCompletionSource<IntPtr>? waiter;
        lock (_sync)
        {
            if (_disposed) return;
            _disposed = true;
            tid = _staThreadId;
            thread = _staThread;
            waiter = _pendingWaiter;
            _pendingWaiter = null;
        }

        waiter?.TrySetResult(IntPtr.Zero);
        if (thread is not null)
        {
            try { _started.Wait(400); } catch { }
            lock (_sync) { tid = _staThreadId; }
            if (tid != 0)
            {
                for (var i = 0; i < 3; i++)
                {
                    if (NativeInterop.PostThreadMessageW(tid, NativeInterop.WM_QUIT, IntPtr.Zero, IntPtr.Zero)) break;
                    Thread.Sleep(15);
                }
            }
            var joined = false;
            try
            {
                joined = _exited.Wait(800) && thread.Join(200);
            }
            catch { }
            if (joined)
            {
                _started.Dispose();
                _exited.Dispose();
            }
            return;
        }
        _started.Dispose();
        _exited.Dispose();
    }
}
