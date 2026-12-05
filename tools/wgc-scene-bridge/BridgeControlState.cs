using System;

namespace ObsidianPrism.WgcBridge;

/// <summary>
/// 控制状态与单调 controlSeq 锁：防止高速最小化/还原、throttle 与 pause/resume/rebind 并发乱序锁死新场景。
/// </summary>
internal sealed class BridgeControlState
{
    private readonly object _lock = new();
    private int _targetFps;
    private bool _switching;
    private bool _standby;
    private bool _paused;
    private bool _throttlePaused;
    private bool _hostMinimizedPaused;
    private bool _hostPausedByMinimize;
    private long _controlSeq;
    private long _currentSwitchSeq;
    private long _commandGen;
    private long _rebindGen;
    private long _latestWakeOrSwitchGen;
    private long _latestPauseOrStandbyGen;
    private long _lastManualResumeOrSwitchSeq;
    private long _lastHostAutoMinSeq;

    public int MaxFps { get; }

    public BridgeControlState(int optsFps)
    {
        MaxFps = Math.Clamp(optsFps, 1, 120);
        _targetFps = MaxFps;
    }

    public int TargetFps { get { lock (_lock) return _targetFps; } }
    public bool IsSwitching { get { lock (_lock) return _switching; } }
    public bool IsStandby { get { lock (_lock) return _standby; } }
    public bool IsHostMinimizedPaused { get { lock (_lock) return _hostMinimizedPaused; } }
    public bool IsHostAutoPaused { get { lock (_lock) return _hostMinimizedPaused || _hostPausedByMinimize; } }
    public bool IsInactive { get { lock (_lock) return _paused || _standby || _switching || _throttlePaused || _targetFps <= 0; } }
    public long CurrentSwitchSeq { get { lock (_lock) return _currentSwitchSeq; } }
    public long RebindGen { get { lock (_lock) return _rebindGen; } }

    public bool TryAcceptControlCommand(
        string type,
        long reqSwitchSeq,
        bool hostAuto,
        out long cmdGen,
        out long rebindGen,
        out bool shouldCancelRebind)
    {
        lock (_lock)
        {
            if (reqSwitchSeq > 0 && reqSwitchSeq < _currentSwitchSeq)
            {
                cmdGen = 0;
                rebindGen = _rebindGen;
                shouldCancelRebind = false;
                return false;
            }
            cmdGen = ++_commandGen;
            ++_controlSeq;
            if (type is "prepare_switch" or "rebind")
            {
                rebindGen = ++_rebindGen;
                _latestWakeOrSwitchGen = cmdGen;
                _lastManualResumeOrSwitchSeq = _controlSeq;
                shouldCancelRebind = type == "prepare_switch";
            }
            else if (type == "resume")
            {
                rebindGen = _rebindGen;
                _latestWakeOrSwitchGen = cmdGen;
                if (!hostAuto) _lastManualResumeOrSwitchSeq = _controlSeq;
                shouldCancelRebind = false;
            }
            else if (type == "standby")
            {
                shouldCancelRebind = !hostAuto || !_switching;
                rebindGen = shouldCancelRebind ? ++_rebindGen : _rebindGen;
                _latestPauseOrStandbyGen = cmdGen;
            }
            else
            {
                rebindGen = _rebindGen;
                _latestPauseOrStandbyGen = cmdGen;
                shouldCancelRebind = false;
            }
            return true;
        }
    }

    public bool TryApplyThrottle(long reqSwitchSeq, int nextFps, bool isZeroPause, out long cmdGen, out bool needPause, out bool needResume)
    {
        lock (_lock)
        {
            if (reqSwitchSeq > 0 && reqSwitchSeq < _currentSwitchSeq)
            {
                cmdGen = 0;
                needPause = false;
                needResume = false;
                return false;
            }
            ++_controlSeq;
            if (isZeroPause)
            {
                _targetFps = 0;
                _throttlePaused = true;
                cmdGen = ++_commandGen;
                _latestPauseOrStandbyGen = cmdGen;
                needPause = !_switching && !_paused && !_standby;
                needResume = false;
            }
            else
            {
                var wasThrottlePaused = _throttlePaused;
                _targetFps = Math.Clamp(nextFps, 1, MaxFps);
                _throttlePaused = false;
                if (wasThrottlePaused)
                {
                    cmdGen = ++_commandGen;
                    _latestWakeOrSwitchGen = cmdGen;
                    needResume = !_switching && !_paused && !_standby && !_hostMinimizedPaused;
                }
                else
                {
                    cmdGen = 0;
                    needResume = false;
                }
                needPause = false;
            }
            return true;
        }
    }

    public bool BeginPrepareSwitch(long reqSwitchSeq, out long effectiveSeq)
    {
        lock (_lock)
        {
            if (reqSwitchSeq > 0 && reqSwitchSeq < _currentSwitchSeq)
            {
                effectiveSeq = _currentSwitchSeq;
                return false;
            }
            if (reqSwitchSeq > _currentSwitchSeq) _currentSwitchSeq = reqSwitchSeq;
            effectiveSeq = _currentSwitchSeq;
            _switching = true;
            _hostPausedByMinimize = false;
            _hostMinimizedPaused = false;
            _lastManualResumeOrSwitchSeq = ++_controlSeq;
            return true;
        }
    }

    public long CommitSwitchSeq(long reqSeq)
    {
        lock (_lock)
        {
            if (reqSeq > _currentSwitchSeq) _currentSwitchSeq = reqSeq;
            return reqSeq > 0 ? reqSeq : _currentSwitchSeq;
        }
    }

    public void CompleteRebind(out int restoredFps)
    {
        lock (_lock)
        {
            _standby = false;
            _paused = false;
            _throttlePaused = false;
            _hostPausedByMinimize = false;
            _hostMinimizedPaused = false;
            _switching = false;
            _lastManualResumeOrSwitchSeq = ++_controlSeq;
            if (_targetFps <= 0)
            {
                _targetFps = MaxFps;
                restoredFps = MaxFps;
            }
            else
            {
                restoredFps = 0;
            }
        }
    }

    public void ClearSwitching() { lock (_lock) { _switching = false; } }

    public bool ShouldSkipPauseOrStandby(long cmdSeq, long cmdGen, bool hostAuto, bool hostHiddenNow)
    {
        lock (_lock)
        {
            if (cmdSeq > 0 && cmdSeq < _currentSwitchSeq) return true;
            if (cmdGen < _latestWakeOrSwitchGen) return true;
            if (hostAuto)
            {
                if (_switching || !hostHiddenNow) return true;
                if (_lastHostAutoMinSeq > 0 && _lastManualResumeOrSwitchSeq > _lastHostAutoMinSeq) return true;
            }
            return false;
        }
    }

    public bool ShouldSkipResume(long cmdSeq, long cmdGen, bool hostAuto)
    {
        lock (_lock)
        {
            if (cmdSeq > 0 && cmdSeq < _currentSwitchSeq) return true;
            if (cmdGen < _latestPauseOrStandbyGen) return true;
            if (hostAuto && _paused && !_hostPausedByMinimize && !_hostMinimizedPaused) return true;
            return false;
        }
    }

    public bool ShouldRunThrottlePause(long cmdGen)
    {
        lock (_lock)
        {
            return cmdGen >= _latestWakeOrSwitchGen && _throttlePaused && !_switching && !_paused && !_standby;
        }
    }

    public bool ShouldRunThrottleResume()
    {
        lock (_lock)
        {
            return !_throttlePaused && !_paused && !_standby && !_hostMinimizedPaused && !_switching;
        }
    }

    public bool ApplyPause(bool hostAuto)
    {
        lock (_lock)
        {
            _paused = true;
            _hostPausedByMinimize = hostAuto;
            if (!hostAuto) _hostMinimizedPaused = false;
            ++_controlSeq;
            return !_standby;
        }
    }

    public void ApplyStandby(bool hostAuto)
    {
        lock (_lock)
        {
            _standby = true;
            _paused = true;
            _switching = false;
            _hostPausedByMinimize = hostAuto;
            if (!hostAuto) _hostMinimizedPaused = false;
            ++_controlSeq;
        }
    }

    public void ApplyResume(bool hostAuto, out int restoredFps)
    {
        lock (_lock)
        {
            _standby = false;
            _paused = false;
            _throttlePaused = false;
            _hostPausedByMinimize = false;
            _hostMinimizedPaused = false;
            _switching = false;
            ++_controlSeq;
            if (!hostAuto) _lastManualResumeOrSwitchSeq = _controlSeq;
            if (_targetFps <= 0)
            {
                _targetFps = MaxFps;
                restoredFps = MaxFps;
            }
            else
            {
                restoredFps = 0;
            }
        }
    }

    public void ClearTransientHostMinimizedIfManualPause()
    {
        lock (_lock)
        {
            if (!_hostPausedByMinimize) _hostMinimizedPaused = false;
        }
    }

    public bool TryEnterHostMinimizeStandby(bool hostMinNow, out long seq)
    {
        lock (_lock)
        {
            if (!hostMinNow || _switching || _paused || _standby || _hostMinimizedPaused)
            {
                seq = 0;
                return false;
            }
            _hostMinimizedPaused = true;
            _hostPausedByMinimize = true;
            _standby = true;
            _paused = true;
            seq = ++_controlSeq;
            _lastHostAutoMinSeq = seq;
            return true;
        }
    }

    public bool TryExitHostMinimize(bool hostMinNow, out bool shouldResumeCapture, out long seq)
    {
        lock (_lock)
        {
            if ((!_hostMinimizedPaused && !_hostPausedByMinimize) || _switching || hostMinNow)
            {
                shouldResumeCapture = false;
                seq = 0;
                return false;
            }
            _hostMinimizedPaused = false;
            if (_hostPausedByMinimize)
            {
                _hostPausedByMinimize = false;
                _paused = false;
                _standby = false;
            }
            seq = ++_controlSeq;
            _latestWakeOrSwitchGen = ++_commandGen;
            shouldResumeCapture = !_paused && !_standby && !_throttlePaused;
            return true;
        }
    }
}
