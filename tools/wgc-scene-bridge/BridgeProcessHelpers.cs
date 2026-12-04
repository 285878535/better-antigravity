using System;
using System.Diagnostics;
using System.IO;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;

namespace ObsidianPrism.WgcBridge;

/// <summary>
/// 父进程看门狗、stdin JSON 控制循环与结构化输出辅助（从 Program.cs 拆分以守住单文件行数与体积预算）。
/// </summary>
internal static class BridgeProcessHelpers
{
    public static void StartParentWatchdog(int parentPid, CancellationTokenSource cts)
    {
        _ = Task.Run(async () =>
        {
            while (!cts.IsCancellationRequested)
            {
                try
                {
                    using var proc = Process.GetProcessById(parentPid);
                    if (proc.HasExited) { cts.Cancel(); break; }
                }
                catch { cts.Cancel(); break; }
                try { await Task.Delay(500, cts.Token).ConfigureAwait(false); }
                catch (OperationCanceledException) { break; }
            }
        }, cts.Token);
    }

    public static void StartStdinCommandLoop(Action<string, JsonElement> onCommand, CancellationTokenSource cts)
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

    public static string TryReadString(JsonElement root, string propName) =>
        root.ValueKind == JsonValueKind.Object && root.TryGetProperty(propName, out var prop) && prop.ValueKind == JsonValueKind.String
            ? (prop.GetString() ?? string.Empty)
            : string.Empty;

    public static int TryReadInt32(JsonElement root, string propName) =>
        root.ValueKind == JsonValueKind.Object && root.TryGetProperty(propName, out var prop) && prop.ValueKind == JsonValueKind.Number && prop.TryGetInt32(out var n) ? n : 0;

    public static long TryReadInt64(JsonElement root, string propName) =>
        root.ValueKind == JsonValueKind.Object && root.TryGetProperty(propName, out var prop) && prop.ValueKind == JsonValueKind.Number && prop.TryGetInt64(out var n) ? n : 0;

    public static bool TryReadBool(JsonElement root, string propName) =>
        root.ValueKind == JsonValueKind.Object && root.TryGetProperty(propName, out var prop) && prop.ValueKind == JsonValueKind.True;

    public static void EmitJson(object payload) { Console.Out.WriteLine(JsonSerializer.Serialize(payload)); Console.Out.Flush(); }

    public static async Task FlushEncoderAfterWakeAsync(
        ICaptureSource capturer,
        IVideoStreamEncoder encoder,
        byte[] flushBuffer,
        object flushLock,
        long prevFrameCounter,
        CancellationToken ct)
    {
        var waitSw = Stopwatch.StartNew();
        while (!ct.IsCancellationRequested && (!capturer.HasRealFrame || capturer.FrameCounter <= prevFrameCounter) && waitSw.ElapsedMilliseconds < 400)
        {
            await Task.Delay(12, ct).ConfigureAwait(false);
        }

        lock (flushLock)
        {
            if (!encoder.TryEncodeFromSource(capturer, prevFrameCounter) && capturer.TryCopyLatestFrame(flushBuffer))
            {
                encoder.TryWriteFrame(flushBuffer);
            }
        }
    }

    public static void BindWinEventStealthHandlers(
        WinEventWatcher watcher,
        WindowManager windowManager,
        Func<string> getActiveTitle,
        Func<bool> isStartupOrSwitching)
    {
        watcher.TargetWindowObserved += (observedHwnd, eventType) =>
        {
            try
            {
                var expectedTitle = getActiveTitle();
                var trusted = WindowManager.IsTrustedTargetWindow(observedHwnd, expectedTitle, requireTitleMatch: true);
                var allowOverlapped = isStartupOrSwitching();
                var earlyCreate = eventType == NativeInterop.EVENT_OBJECT_CREATE
                    && WindowManager.IsWeWindowForEarlyStealth(observedHwnd, expectedTitle);
                if (!trusted && !earlyCreate) return;
                if (earlyCreate && !trusted && !allowOverlapped) return;

                if (eventType == NativeInterop.EVENT_OBJECT_CREATE
                    || eventType == NativeInterop.EVENT_OBJECT_SHOW
                    || eventType == NativeInterop.EVENT_OBJECT_NAMECHANGE
                    || eventType == NativeInterop.EVENT_OBJECT_REORDER
                    || eventType == NativeInterop.EVENT_OBJECT_LOCATIONCHANGE)
                {
                    windowManager.ApplyPreCaptureStealth(observedHwnd, expectedTitle);
                    windowManager.RestoreHostForegroundIfNeeded(default, expectedTitle, allowOverlapped);
                }
            }
            catch { }
        };

        watcher.WeForegroundDetected += fgHwnd =>
        {
            try
            {
                var expectedTitle = getActiveTitle();
                var allowOverlapped = isStartupOrSwitching();
                if (!windowManager.IsCapturedOrSceneWindow(fgHwnd, expectedTitle, allowOverlapped))
                {
                    windowManager.UpdateExternalForegroundWindow(fgHwnd, expectedTitle, allowOverlapped);
                    return;
                }

                windowManager.PinToBottomNoMove(windowManager.MainHwnd);
                if (fgHwnd != windowManager.MainHwnd) windowManager.PinToBottomNoMove(fgHwnd);
                windowManager.RestoreHostForegroundIfNeeded(fgHwnd, expectedTitle, allowOverlapped);
            }
            catch { }
        };

        watcher.ExternalForegroundChanged += fgHwnd =>
        {
            try
            {
                windowManager.UpdateExternalForegroundWindow(fgHwnd, getActiveTitle(), isStartupOrSwitching());
            }
            catch { }
        };
    }
}
