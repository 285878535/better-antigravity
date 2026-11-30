using System;
using System.Diagnostics;
using System.IO;
using System.Runtime.InteropServices;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;

namespace ObsidianPrism.WgcBridge;

/// <summary>
/// Obsidian Prism 零遮挡 WGC 实时采集桥主入口。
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
        StartStdinWatchdog(cts);

        var windowManager = new WindowManager(opts.Width, opts.Height);
        var hwnd = await windowManager.WaitForTargetWindowAsync(opts.WindowTitle, opts.WaitWindowMs, cts.Token)
            .ConfigureAwait(false);

        if (hwnd == IntPtr.Zero)
        {
            EmitJson(new
            {
                @event = "error",
                code = "WINDOW_NOT_FOUND",
                message = $"Timed out waiting for window \"{opts.WindowTitle}\""
            });
            return 1;
        }

        using var capturer = new WgcCapturer(opts.Width, opts.Height);
        capturer.TargetClosed += () => cts.Cancel();

        using var encoder = new H264StreamEncoder(opts.FfmpegPath, opts.Encoder, opts.Width, opts.Height, opts.Fps);
        var bakeRecorder = new BakeRecorder(opts.FfmpegPath, opts.Encoder, opts.Width, opts.Height, capturer);

        var paused = 0;
        LocalWebSocketServer? wsServer = null;
        wsServer = new LocalWebSocketServer(
            opts.Port,
            opts.Token,
            () => encoder.GetLatestKeyframePacket(),
            (nx, ny) => windowManager.ForwardMouseMove(nx, ny),
            isPaused => Interlocked.Exchange(ref paused, isPaused ? 1 : 0),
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
            },
            () => cts.Cancel());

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
            // 先拿到非 0x0 的有效 GraphicsCaptureItem，再施放 WS_EX_TOOLWINDOW | WS_EX_NOACTIVATE + HWND_BOTTOM
            capturer.Start(hwnd);
            windowManager.ApplyBackgroundWindowStyles();

            var frameBuffer = new byte[opts.Width * opts.Height * 4];
            // 等待首帧（最多 1500ms）后提前激活编码器，确保 ready 后秒出首帧并确认实际编码器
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

            var frameIntervalMs = 1000.0 / opts.Fps;
            var paceSw = Stopwatch.StartNew();
            long frameIndex = 0;

            while (!cts.IsCancellationRequested && windowManager.IsTargetValid())
            {
                windowManager.EnsureBackgroundAlive();

                if (Volatile.Read(ref paused) == 0 && capturer.TryCopyLatestFrame(frameBuffer))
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
                    // 掉帧追赶重置基线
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

    private static void StartStdinWatchdog(CancellationTokenSource cts)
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
                    if (line.Contains("shutdown", StringComparison.OrdinalIgnoreCase))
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

    private static void EmitJson(object payload)
    {
        Console.Out.WriteLine(JsonSerializer.Serialize(payload));
        Console.Out.Flush();
    }
}
