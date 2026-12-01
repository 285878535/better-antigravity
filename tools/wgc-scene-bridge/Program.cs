using System;
using System.Diagnostics;
using System.IO;
using System.Runtime.InteropServices;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;

namespace ObsidianPrism.WgcBridge;

/// <summary>
/// Obsidian Prism 常驻零遮挡 WGC 实时采集桥主入口。
/// 全程保持 ffmpeg / LocalWebSocketServer 不断流，支持热切重绑、温热待命、真暂停省电与动态帧率节流。
/// </summary>
internal static class Program
{
    public static async Task<int> Main(string[] args)
    {
        if (!BridgeOptions.TryParse(args, out var opts, out var parseErr))
        {
            EmitJson(new { @event = "error", code = "INVALID_ARGS", message = parseErr });
            return 2;
        }

        using var cts = new CancellationTokenSource();
        using var sigInt = PosixSignalRegistration.Create(PosixSignal.SIGINT, ctx =>
        {
            ctx.Cancel = true;
            cts.Cancel();
        });
        using var sigTerm = PosixSignalRegistration.Create(PosixSignal.SIGTERM, ctx =>
        {
            ctx.Cancel = true;
            cts.Cancel();
        });
        Console.CancelKeyPress += (_, e) =>
        {
            e.Cancel = true;
            cts.Cancel();
        };

        if (opts.ParentPid > 0)
        {
            StartParentWatchdog(opts.ParentPid, cts);
        }

        var activeWindowTitle = opts.WindowTitle;
        var activeWorkshopId = string.Empty;
        var activePreviewUrl = string.Empty;
        var windowManager = new WindowManager(opts.Width, opts.Height);
        using var winEventWatcher = new WinEventWatcher(activeWindowTitle);
        winEventWatcher.Start();

        var switching = 0;
        var standby = 0;
        var paused = 0;
        var targetFps = Math.Clamp(opts.Fps, 1, 60);
        long currentSwitchSeq = 0;

        winEventWatcher.TargetWindowObserved += (observedHwnd, _) =>
        {
            if (Volatile.Read(ref switching) == 1 || observedHwnd != windowManager.MainHwnd)
            {
                windowManager.ApplyPreCaptureStealth(observedHwnd);
            }
        };

        var hwnd = await windowManager.WaitForTargetWindowAsync(activeWindowTitle, opts.WaitWindowMs, cts.Token, winEventWatcher)
            .ConfigureAwait(false);

        if (hwnd == IntPtr.Zero)
        {
            EmitJson(new
            {
                @event = "error",
                code = "WINDOW_NOT_FOUND",
                message = $"Timed out waiting for window \"{activeWindowTitle}\""
            });
            return 1;
        }

        using var capturer = new WgcCapturer(opts.Width, opts.Height);
        using var encoder = new H264StreamEncoder(opts.FfmpegPath, opts.Encoder, opts.Width, opts.Height, opts.Fps);
        var bakeRecorder = new BakeRecorder(opts.FfmpegPath, opts.Encoder, opts.Width, opts.Height, capturer);
        using var controlGate = new SemaphoreSlim(1, 1);
        var flushBuffer = new byte[opts.Width * opts.Height * 4];
        var flushLock = new object();

        LocalWebSocketServer? wsServer = null;

        void BroadcastState(string status, long seq = 0, IntPtr? boundHwnd = null, bool? sameHwnd = null)
        {
            wsServer?.BroadcastTextJson(JsonSerializer.Serialize(new
            {
                type = "scene_state",
                workshopId = activeWorkshopId,
                status,
                switchSeq = seq > 0 ? seq : Interlocked.Read(ref currentSwitchSeq),
                hwnd = boundHwnd.HasValue ? $"0x{boundHwnd.Value.ToInt64():X8}" : null,
                sameHwnd
            }));
        }

        async Task FlushEncoderAfterWakeAsync(long prevFrameCounter, CancellationToken ct)
        {
            var waitSw = Stopwatch.StartNew();
            while (!ct.IsCancellationRequested && capturer.FrameCounter <= prevFrameCounter && waitSw.ElapsedMilliseconds < 250)
            {
                await Task.Delay(12, ct).ConfigureAwait(false);
            }

            lock (flushLock)
            {
                if (capturer.TryCopyLatestFrame(flushBuffer))
                {
                    encoder.TryWriteFrame(flushBuffer);
                }
            }
        }

        async Task PerformRebindAsync(string reqTitle, long seq)
        {
            await controlGate.WaitAsync(cts.Token).ConfigureAwait(false);
            try
            {
                if (!string.IsNullOrWhiteSpace(reqTitle))
                {
                    activeWindowTitle = reqTitle.Trim();
                    winEventWatcher.UpdateTargetTitle(activeWindowTitle);
                }
                if (seq > 0)
                {
                    Interlocked.Exchange(ref currentSwitchSeq, seq);
                }

                var prevCounter = capturer.FrameCounter;
                var prevHwnd = capturer.CurrentHwnd;

                var resolvedHwnd = await windowManager.WaitForTargetWindowAsync(
                    activeWindowTitle,
                    3500,
                    cts.Token,
                    winEventWatcher).ConfigureAwait(false);

                if (resolvedHwnd == IntPtr.Zero && prevHwnd != IntPtr.Zero && NativeInterop.IsWindow(prevHwnd))
                {
                    resolvedHwnd = prevHwnd;
                }

                if (resolvedHwnd == IntPtr.Zero)
                {
                    Volatile.Write(ref switching, 0);
                    wsServer?.BroadcastTextJson(JsonSerializer.Serialize(new
                    {
                        type = "scene_switched",
                        ok = false,
                        switchSeq = Interlocked.Read(ref currentSwitchSeq),
                        error = "WINDOW_NOT_FOUND"
                    }));
                    return;
                }

                var sameHwnd = resolvedHwnd == prevHwnd && prevHwnd != IntPtr.Zero;
                windowManager.BindWindow(resolvedHwnd);

                if (sameHwnd)
                {
                    windowManager.RefreshRenderChild();
                    if (capturer.IsPaused)
                    {
                        windowManager.ApplyPreCaptureStealth(resolvedHwnd);
                        capturer.ResumeCapture(resolvedHwnd);
                    }
                    windowManager.ApplyPostCaptureStealth(resolvedHwnd);
                }
                else
                {
                    windowManager.ApplyPreCaptureStealth(resolvedHwnd);
                    capturer.Rebind(resolvedHwnd);
                    windowManager.ApplyPostCaptureStealth(resolvedHwnd);
                }

                Volatile.Write(ref standby, 0);
                Volatile.Write(ref paused, 0);
                Volatile.Write(ref switching, 0);

                await FlushEncoderAfterWakeAsync(prevCounter, cts.Token).ConfigureAwait(false);

                var effectiveSeq = Interlocked.Read(ref currentSwitchSeq);
                BroadcastState("streaming", effectiveSeq, resolvedHwnd, sameHwnd);
                wsServer?.BroadcastTextJson(JsonSerializer.Serialize(new
                {
                    type = "scene_switched",
                    ok = true,
                    workshopId = activeWorkshopId,
                    switchSeq = effectiveSeq,
                    previewUrl = activePreviewUrl,
                    hwnd = $"0x{resolvedHwnd.ToInt64():X8}",
                    sameHwnd
                }));
            }
            catch (OperationCanceledException)
            {
                // 正常关闭
            }
            catch (Exception ex)
            {
                Volatile.Write(ref switching, 0);
                wsServer?.BroadcastTextJson(JsonSerializer.Serialize(new
                {
                    type = "scene_switched",
                    ok = false,
                    switchSeq = Interlocked.Read(ref currentSwitchSeq),
                    error = ex.Message
                }));
            }
            finally
            {
                controlGate.Release();
            }
        }

        async Task PerformResumeAsync()
        {
            await controlGate.WaitAsync(cts.Token).ConfigureAwait(false);
            try
            {
                var prevCounter = capturer.FrameCounter;
                Volatile.Write(ref standby, 0);
                Volatile.Write(ref paused, 0);
                Volatile.Write(ref switching, 0);

                var targetHwnd = windowManager.IsTargetValid()
                    ? windowManager.MainHwnd
                    : WindowManager.FindMatchingWindow(activeWindowTitle);
                if (targetHwnd != IntPtr.Zero)
                {
                    windowManager.BindWindow(targetHwnd);
                    windowManager.ApplyPreCaptureStealth(targetHwnd);
                    capturer.ResumeCapture(targetHwnd);
                    windowManager.ApplyPostCaptureStealth(targetHwnd);
                }
                else
                {
                    capturer.ResumeCapture();
                }

                await FlushEncoderAfterWakeAsync(prevCounter, cts.Token).ConfigureAwait(false);
                BroadcastState("streaming", boundHwnd: windowManager.MainHwnd);
            }
            catch
            {
                // 忽略恢复瞬时异常
            }
            finally
            {
                controlGate.Release();
            }
        }

        void HandleControlCommand(string type, JsonElement root)
        {
            switch (type)
            {
                case "prepare_switch":
                {
                    var seq = TryReadInt64(root, "switchSeq");
                    if (seq > 0) Interlocked.Exchange(ref currentSwitchSeq, seq);
                    var reqWid = TryReadString(root, "workshopId");
                    if (!string.IsNullOrWhiteSpace(reqWid)) activeWorkshopId = reqWid.Trim();
                    var reqPreview = TryReadString(root, "previewUrl");
                    if (!string.IsNullOrWhiteSpace(reqPreview)) activePreviewUrl = reqPreview.Trim();
                    var reqTitle = TryReadString(root, "windowTitle");
                    if (!string.IsNullOrWhiteSpace(reqTitle))
                    {
                        activeWindowTitle = reqTitle.Trim();
                        winEventWatcher.UpdateTargetTitle(activeWindowTitle);
                    }
                    Volatile.Write(ref switching, 1);
                    winEventWatcher.ResetObservation();
                    BroadcastState("switching", seq);
                    break;
                }
                case "rebind":
                {
                    var seq = TryReadInt64(root, "switchSeq");
                    var reqWid = TryReadString(root, "workshopId");
                    if (!string.IsNullOrWhiteSpace(reqWid)) activeWorkshopId = reqWid.Trim();
                    var reqPreview = TryReadString(root, "previewUrl");
                    if (!string.IsNullOrWhiteSpace(reqPreview)) activePreviewUrl = reqPreview.Trim();
                    var reqTitle = TryReadString(root, "windowTitle");
                    Volatile.Write(ref switching, 1);
                    _ = Task.Run(() => PerformRebindAsync(reqTitle, seq), cts.Token);
                    break;
                }
                case "pause":
                {
                    Volatile.Write(ref paused, 1);
                    capturer.PauseCapture();
                    if (Volatile.Read(ref standby) == 0)
                    {
                        BroadcastState("paused");
                    }
                    break;
                }
                case "resume":
                {
                    _ = Task.Run(PerformResumeAsync, cts.Token);
                    break;
                }
                case "standby":
                {
                    Volatile.Write(ref standby, 1);
                    Volatile.Write(ref paused, 1);
                    Volatile.Write(ref switching, 0);
                    capturer.PauseCapture();
                    BroadcastState("standby");
                    break;
                }
                case "throttle":
                {
                    var reqFps = TryReadInt32(root, "fps");
                    var nextFps = reqFps > 0 ? Math.Clamp(reqFps, 1, 60) : Math.Clamp(opts.Fps, 1, 60);
                    Interlocked.Exchange(ref targetFps, nextFps);
                    break;
                }
                case "shutdown":
                    cts.Cancel();
                    break;
            }
        }

        StartStdinCommandLoop(HandleControlCommand, cts);

        capturer.TargetClosed += () =>
        {
            // 热切或温热待命期间旧窗口可能重建，不触发常驻桥退出
            if (Volatile.Read(ref switching) == 1 || Volatile.Read(ref standby) == 1) return;
        };

        wsServer = new LocalWebSocketServer(
            opts.Port,
            opts.Token,
            () => encoder.GetLatestKeyframePacket(),
            (nx, ny) => windowManager.ForwardMouseMove(nx, ny),
            HandleControlCommand,
            (outPath, durSec) =>
            {
                bakeRecorder.TryStartBake(
                    outPath,
                    durSec,
                    pct => wsServer?.BroadcastTextJson(JsonSerializer.Serialize(new { type = "bake_progress", pct })),
                    (ok, path, bytes, err) => wsServer?.BroadcastTextJson(JsonSerializer.Serialize(new
                    {
                        type = "bake_done",
                        ok,
                        outputPath = path,
                        bytes,
                        error = err
                    })),
                    cts.Token);
            });

        string? encoderFatal = null;
        encoder.EncoderFailed += err =>
        {
            Volatile.Write(ref encoderFatal, err);
            cts.Cancel();
        };
        encoder.AccessUnitReady += (packet, isKey) =>
        {
            wsServer.BroadcastVideoPacket(packet, isKey);
        };

        try
        {
            wsServer.Start(cts.Token);
            encoder.Start(cts.Token);

            // 两段式零闪隐身锁：捕获前先 DeleteTab + 无激活/穿透 + 虚拟屏边缘 1px 交集置底
            windowManager.BindWindow(hwnd);
            windowManager.ApplyPreCaptureStealth(hwnd);
            capturer.Start(hwnd);
            // CreateForWindow + StartCapture 成功后立刻补上 WS_EX_TOOLWINDOW 移出 Alt+Tab
            windowManager.ApplyPostCaptureStealth(hwnd);

            var frameBuffer = new byte[opts.Width * opts.Height * 4];
            var primeSw = Stopwatch.StartNew();
            while (!cts.IsCancellationRequested && !capturer.HasRealFrame && primeSw.ElapsedMilliseconds < 1500)
            {
                await Task.Delay(15, cts.Token).ConfigureAwait(false);
            }
            if (capturer.TryCopyLatestFrame(frameBuffer))
            {
                encoder.TryWriteFrame(frameBuffer);
            }

            EmitJson(new
            {
                @event = "ready",
                port = wsServer.BoundPort,
                hwnd = $"0x{hwnd.ToInt64():X8}",
                width = opts.Width,
                height = opts.Height,
                fps = opts.Fps,
                encoder = encoder.ActiveEncoder
            });
            BroadcastState("streaming", boundHwnd: hwnd);

            var lastFps = Math.Clamp(Volatile.Read(ref targetFps), 1, 60);
            var frameIntervalMs = 1000.0 / lastFps;
            var paceSw = Stopwatch.StartNew();
            long frameIndex = 0;
            long invalidWindowSinceTick = 0;

            while (!cts.IsCancellationRequested)
            {
                var isInactive = Volatile.Read(ref paused) == 1
                    || Volatile.Read(ref standby) == 1
                    || Volatile.Read(ref switching) == 1;

                if (isInactive)
                {
                    invalidWindowSinceTick = 0;
                    await Task.Delay(40, cts.Token).ConfigureAwait(false);
                    paceSw.Restart();
                    frameIndex = 0;
                    continue;
                }

                if (!windowManager.IsTargetValid())
                {
                    var recovered = WindowManager.FindMatchingWindow(activeWindowTitle);
                    if (recovered != IntPtr.Zero)
                    {
                        invalidWindowSinceTick = 0;
                        await PerformRebindAsync(activeWindowTitle, 0).ConfigureAwait(false);
                        continue;
                    }
                    if (invalidWindowSinceTick == 0)
                    {
                        invalidWindowSinceTick = Environment.TickCount64;
                    }
                    else if (Environment.TickCount64 - invalidWindowSinceTick > 2500)
                    {
                        break;
                    }
                    await Task.Delay(50, cts.Token).ConfigureAwait(false);
                    continue;
                }
                invalidWindowSinceTick = 0;

                windowManager.EnsureBackgroundAlive();

                var curFps = Math.Clamp(Volatile.Read(ref targetFps), 1, 60);
                if (curFps != lastFps)
                {
                    lastFps = curFps;
                    frameIntervalMs = 1000.0 / curFps;
                    paceSw.Restart();
                    frameIndex = 0;
                }

                if (capturer.TryCopyLatestFrame(frameBuffer))
                {
                    encoder.TryWriteFrame(frameBuffer);
                }

                frameIndex++;
                var nextTickMs = frameIndex * frameIntervalMs;
                var waitMs = (int)(nextTickMs - paceSw.Elapsed.TotalMilliseconds);
                if (waitMs > 1)
                {
                    await Task.Delay(waitMs, cts.Token).ConfigureAwait(false);
                }
                else if (waitMs < -frameIntervalMs * 4)
                {
                    paceSw.Restart();
                    frameIndex = 0;
                }
            }
        }
        catch (OperationCanceledException)
        {
            var fatalErr = Volatile.Read(ref encoderFatal);
            if (!string.IsNullOrEmpty(fatalErr))
            {
                EmitJson(new { @event = "error", code = "ENCODER_FAILED", message = fatalErr });
                return 1;
            }
        }
        catch (Exception ex)
        {
            EmitJson(new { @event = "error", code = "BRIDGE_FAILED", message = ex.Message });
            return 1;
        }
        finally
        {
            wsServer?.Dispose();
        }

        return 0;
    }

    private static void StartParentWatchdog(int parentPid, CancellationTokenSource cts)
    {
        _ = Task.Run(async () =>
        {
            while (!cts.IsCancellationRequested)
            {
                try
                {
                    using var proc = Process.GetProcessById(parentPid);
                    if (proc.HasExited)
                    {
                        cts.Cancel();
                        break;
                    }
                }
                catch
                {
                    cts.Cancel();
                    break;
                }
                try
                {
                    await Task.Delay(500, cts.Token).ConfigureAwait(false);
                }
                catch (OperationCanceledException)
                {
                    break;
                }
            }
        }, cts.Token);
    }

    private static void StartStdinCommandLoop(Action<string, JsonElement> onCommand, CancellationTokenSource cts)
    {
        if (!Console.IsInputRedirected) return;
        _ = Task.Run(async () =>
        {
            var startTick = Environment.TickCount64;
            try
            {
                using var reader = new StreamReader(Console.OpenStandardInput());
                while (!cts.IsCancellationRequested)
                {
                    var line = await reader.ReadLineAsync(cts.Token).ConfigureAwait(false);
                    if (line is null)
                    {
                        // 若启动 <150ms 即 EOF（如父进程 stdio: 'ignore' 指向 NUL），不误杀；否则视为父管道断开
                        if (Environment.TickCount64 - startTick > 150)
                        {
                            cts.Cancel();
                        }
                        break;
                    }

                    var trimmed = line.Trim();
                    if (trimmed.Length == 0) continue;

                    if (trimmed.StartsWith('{'))
                    {
                        try
                        {
                            using var doc = JsonDocument.Parse(trimmed);
                            var root = doc.RootElement;
                            if (root.TryGetProperty("type", out var typeProp))
                            {
                                var cmdType = typeProp.GetString();
                                if (!string.IsNullOrWhiteSpace(cmdType))
                                {
                                    onCommand(cmdType, root.Clone());
                                    if (string.Equals(cmdType, "shutdown", StringComparison.Ordinal)) break;
                                    continue;
                                }
                            }
                        }
                        catch
                        {
                            // 畸形 JSON 回退纯文本检测
                        }
                    }

                    if (trimmed.Contains("shutdown", StringComparison.OrdinalIgnoreCase))
                    {
                        cts.Cancel();
                        break;
                    }
                }
            }
            catch
            {
                // 忽略流关闭异常
            }
        }, cts.Token);
    }

    private static string TryReadString(JsonElement root, string propName)
    {
        return root.ValueKind == JsonValueKind.Object
            && root.TryGetProperty(propName, out var prop)
            && prop.ValueKind == JsonValueKind.String
            ? (prop.GetString() ?? string.Empty)
            : string.Empty;
    }

    private static int TryReadInt32(JsonElement root, string propName)
    {
        if (root.ValueKind == JsonValueKind.Object && root.TryGetProperty(propName, out var prop))
        {
            if (prop.ValueKind == JsonValueKind.Number && prop.TryGetInt32(out var n)) return n;
        }
        return 0;
    }

    private static long TryReadInt64(JsonElement root, string propName)
    {
        if (root.ValueKind == JsonValueKind.Object && root.TryGetProperty(propName, out var prop))
        {
            if (prop.ValueKind == JsonValueKind.Number && prop.TryGetInt64(out var n)) return n;
        }
        return 0;
    }

    private static void EmitJson(object payload)
    {
        Console.Out.WriteLine(JsonSerializer.Serialize(payload));
        Console.Out.Flush();
    }
}
