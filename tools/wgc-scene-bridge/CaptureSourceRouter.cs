using System;
using System.Threading;

namespace ObsidianPrism.WgcBridge;

internal sealed class CaptureSourceRouter : ICaptureSource
{
    private readonly int _width;
    private readonly int _height;
    private readonly string _mode;
    private readonly object _switchLock = new();
    private ICaptureSource _active;
    private long _deviceGeneration = 1;
    private int _targetFps = 60;
    private bool _disposed;

    public CaptureSourceRouter(string mode, int width, int height)
    {
        _mode = mode;
        _width = width;
        _height = height;
        _active = CreateInitialSource();
        Hook(_active);
    }

    public string BackendName => _active.BackendName;
    public bool BorderDisabled => _active.BorderDisabled;
    public IntPtr CurrentHwnd => _active.CurrentHwnd;
    public bool IsPaused => _active.IsPaused;
    public long FrameCounter => _active.FrameCounter;
    public long LastFrameTick { get { lock (_switchLock) return _disposed ? 0 : _active.LastFrameTick; } }
    public bool HasRealFrame => _active.HasRealFrame;
    public IntPtr D3D11Device { get { lock (_switchLock) return _disposed ? IntPtr.Zero : _active.D3D11Device; } }
    public IntPtr D3D11Context { get { lock (_switchLock) return _disposed ? IntPtr.Zero : _active.D3D11Context; } }
    public long DeviceGeneration => Volatile.Read(ref _deviceGeneration);

    public event Action? TargetClosed;
    public event Action<long>? FrameReady;

    public void SetTargetFps(int fps)
    {
        var next = fps <= 0 ? 0 : Math.Clamp(fps, 1, 120);
        Volatile.Write(ref _targetFps, next);
        _active.SetTargetFps(next);
    }

    public void Start(IntPtr hwnd)
    {
        try
        {
            _active.Start(hwnd);
        }
        catch when (_mode == "auto" && IsWgcActive())
        {
            Console.Error.WriteLine("[capture-router] wgc_start_failed switching=printwindow-renderfull");
            SwitchToPrintWindow(hwnd);
            return;
        }

        if (_mode == "auto" && IsWgcActive() && !_active.BorderDisabled)
        {
            Console.Error.WriteLine("[capture-router] wgc_borderless_unavailable switching=printwindow-renderfull");
            SwitchToPrintWindow(hwnd);
        }
    }

    public void Rebind(IntPtr newHwnd)
    {
        try
        {
            _active.Rebind(newHwnd);
        }
        catch when (_mode == "auto" && IsWgcActive())
        {
            Console.Error.WriteLine("[capture-router] wgc_rebind_failed switching=printwindow-renderfull");
            SwitchToPrintWindow(newHwnd);
            return;
        }

        if (_mode == "auto" && IsWgcActive() && !_active.BorderDisabled)
        {
            Console.Error.WriteLine("[capture-router] wgc_borderless_unavailable_on_rebind switching=printwindow-renderfull");
            SwitchToPrintWindow(newHwnd);
        }
    }

    public void PauseCapture() => _active.PauseCapture();
    public bool ResumeCapture(IntPtr fallbackHwnd = default) => _active.ResumeCapture(fallbackHwnd);
    public void ResetFrameState() => _active.ResetFrameState();
    public bool TryCopyLatestFrame(byte[] destination)
    {
        lock (_switchLock) return !_disposed && _active.TryCopyLatestFrame(destination);
    }

    public bool TryCopyLatestGpuTexture(IntPtr dstBgraTexture, out long frameSeq)
    {
        lock (_switchLock)
        {
            if (_disposed) { frameSeq = 0; return false; }
            return _active.TryCopyLatestGpuTexture(dstBgraTexture, out frameSeq);
        }
    }

    public bool TryUsePrintWindowFallback(IntPtr hwnd)
    {
        if (_mode != "auto" || !IsWgcActive()) return false;
        SwitchToPrintWindow(hwnd);
        return true;
    }

    /// <summary>WGC 后端是否超过 stallMs 未产出新帧（切换到 PrintWindow 离屏后永远返回 false）。</summary>
    public bool IsWgcStalled(int stallMs)
    {
        lock (_switchLock)
        {
            if (_disposed || !_active.BackendName.StartsWith("wgc", StringComparison.Ordinal)) return false;
            var lastTick = _active.LastFrameTick;
            return lastTick > 0 && Environment.TickCount64 - lastTick > Math.Max(1, stallMs);
        }
    }

    private bool IsWgcActive() => _active.BackendName.StartsWith("wgc", StringComparison.Ordinal);

    private ICaptureSource CreateInitialSource()
    {
        return _mode == "printwindow"
            ? new PrintWindowCapturer(_width, _height)
            : new WgcCapturer(_width, _height);
    }

    private void SwitchToPrintWindow(IntPtr hwnd)
    {
        var next = new PrintWindowCapturer(_width, _height);
        next.SetTargetFps(Volatile.Read(ref _targetFps));
        ICaptureSource prev;
        lock (_switchLock)
        {
            if (_disposed) { next.Dispose(); return; }
            prev = _active;
            Unhook(prev);
            _active = next;
            Interlocked.Increment(ref _deviceGeneration);
            Hook(next);
            try { prev.Dispose(); } catch { }
        }
        next.Start(hwnd);
    }

    private void Hook(ICaptureSource source)
    {
        source.TargetClosed += OnTargetClosed;
        source.FrameReady += OnFrameReady;
    }

    private void Unhook(ICaptureSource source)
    {
        source.TargetClosed -= OnTargetClosed;
        source.FrameReady -= OnFrameReady;
    }

    private void OnTargetClosed() => TargetClosed?.Invoke();
    private void OnFrameReady(long frameSeq) => FrameReady?.Invoke(frameSeq);

    public void Dispose()
    {
        if (_disposed) return;
        _disposed = true;
        Unhook(_active);
        _active.Dispose();
    }
}
