using System;
using System.Diagnostics;
using System.IO;
using System.Threading;
using System.Threading.Tasks;

namespace ObsidianPrism.WgcBridge;

/// <summary>
/// 复用零遮挡 WGC 画面执行按需 60fps MP4 固化录播（含路径白名单防穿越校验）。
/// </summary>
internal sealed class BakeRecorder
{
    private readonly string _ffmpegPath;
    private readonly string _preferredEncoder;
    private readonly int _width;
    private readonly int _height;
    private readonly ICaptureSource _capturer;
    private readonly object _bakeLock = new();
    private CancellationTokenSource? _activeBakeCts;
    private int _isRunning;

    public BakeRecorder(string ffmpegPath, string preferredEncoder, int width, int height, ICaptureSource capturer)
    {
        _ffmpegPath = ffmpegPath;
        _preferredEncoder = preferredEncoder;
        _width = width;
        _height = height;
        _capturer = capturer;
    }

    public static bool TryValidateOutputPath(string rawPath, out string fullPath, out string error)
    {
        fullPath = string.Empty;
        error = string.Empty;

        if (string.IsNullOrWhiteSpace(rawPath))
        {
            error = "missing_output_path";
            return false;
        }
        if (rawPath.StartsWith(@"\\", StringComparison.Ordinal) || rawPath.StartsWith("//", StringComparison.Ordinal))
        {
            error = "unc_path_forbidden";
            return false;
        }
        if (!Path.IsPathRooted(rawPath))
        {
            error = "relative_path_forbidden";
            return false;
        }

        string resolved;
        try
        {
            resolved = Path.GetFullPath(rawPath);
        }
        catch
        {
            error = "invalid_output_path";
            return false;
        }

        if (!resolved.EndsWith(".mp4", StringComparison.OrdinalIgnoreCase))
        {
            error = "must_be_mp4";
            return false;
        }

        var userProfile = Environment.GetFolderPath(Environment.SpecialFolder.UserProfile);
        var localAppData = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
        var appData = Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData);
        var allowedRoots = new[]
        {
            string.IsNullOrWhiteSpace(userProfile) ? string.Empty : Path.Combine(userProfile, ".gemini", "antigravity", "sidecar_data", "obsidian-prism"),
            string.IsNullOrWhiteSpace(userProfile) ? string.Empty : Path.Combine(userProfile, ".gemini", "config", "plugins", "obsidian-prism"),
            string.IsNullOrWhiteSpace(localAppData) ? string.Empty : Path.Combine(localAppData, "obsidian-prism"),
            string.IsNullOrWhiteSpace(appData) ? string.Empty : Path.Combine(appData, "obsidian-prism"),
            Path.GetTempPath().TrimEnd(Path.DirectorySeparatorChar, Path.AltDirectorySeparatorChar)
        };

        var matchedRoot = string.Empty;
        foreach (var root in allowedRoots)
        {
            if (string.IsNullOrWhiteSpace(root)) continue;
            var normRoot = Path.GetFullPath(root).TrimEnd(Path.DirectorySeparatorChar) + Path.DirectorySeparatorChar;
            if (resolved.StartsWith(normRoot, StringComparison.OrdinalIgnoreCase))
            {
                matchedRoot = normRoot.TrimEnd(Path.DirectorySeparatorChar);
                break;
            }
        }

        if (string.IsNullOrEmpty(matchedRoot))
        {
            error = "output_path_outside_allowlist";
            return false;
        }

        if (HasReparsePointInChain(resolved, matchedRoot))
        {
            error = "reparse_point_forbidden";
            return false;
        }

        fullPath = resolved;
        return true;
    }

    private static bool HasReparsePointInChain(string targetFullPath, string matchedRoot)
    {
        try
        {
            var cur = targetFullPath;
            while (!string.IsNullOrEmpty(cur))
            {
                if (File.Exists(cur) || Directory.Exists(cur))
                {
                    var attrs = File.GetAttributes(cur);
                    if ((attrs & FileAttributes.ReparsePoint) != 0) return true;
                }
                if (cur.Equals(matchedRoot, StringComparison.OrdinalIgnoreCase)) break;
                var parent = Path.GetDirectoryName(cur);
                if (string.IsNullOrEmpty(parent) || parent.Equals(cur, StringComparison.OrdinalIgnoreCase)) break;
                cur = parent;
            }
        }
        catch
        {
            return true;
        }
        return false;
    }

    public void CancelActiveBake()
    {
        lock (_bakeLock)
        {
            try { _activeBakeCts?.Cancel(); } catch { }
        }
    }

    public bool TryStartBake(
        string rawOutputPath,
        int durationSec,
        Action<int> onProgress,
        Action<bool, string, long, string?> onDone,
        CancellationToken ct)
    {
        if (!TryValidateOutputPath(rawOutputPath, out var outputPath, out var err))
        {
            onDone(false, rawOutputPath, 0, err);
            return false;
        }

        if (Interlocked.CompareExchange(ref _isRunning, 1, 0) != 0)
        {
            onDone(false, outputPath, 0, "bake_already_running");
            return false;
        }

        CancellationTokenSource bakeCts;
        lock (_bakeLock)
        {
            bakeCts = CancellationTokenSource.CreateLinkedTokenSource(ct);
            _activeBakeCts = bakeCts;
        }

        var clampedSec = Math.Clamp(durationSec <= 0 ? 15 : durationSec, 1, 120);
        _ = Task.Run(() => RunBakeAsync(outputPath, clampedSec, onProgress, onDone, bakeCts), CancellationToken.None);
        return true;
    }

    private async Task RunBakeAsync(
        string outputPath,
        int durationSec,
        Action<int> onProgress,
        Action<bool, string, long, string?> onDone,
        CancellationTokenSource bakeCts)
    {
        var ct = bakeCts.Token;
        const int bakeFps = 60;
        var totalFrames = durationSec * bakeFps;
        var frameBuf = new byte[_width * _height * 4];
        var tempOutputPath = Path.Combine(
            Path.GetDirectoryName(outputPath) ?? Path.GetTempPath(),
            $"{Path.GetFileNameWithoutExtension(outputPath)}.part.{Environment.ProcessId}.mp4");
        Process? proc = null;

        try
        {
            var dir = Path.GetDirectoryName(outputPath);
            if (!string.IsNullOrEmpty(dir))
            {
                Directory.CreateDirectory(dir);
            }

            // 等待真实非暂停且有效的新帧就绪，防止温备/刚切换时录下黑帧或旧场景残留帧
            var waitSw = Stopwatch.StartNew();
            while (!ct.IsCancellationRequested && (!_capturer.HasRealFrame || _capturer.IsPaused) && waitSw.ElapsedMilliseconds < 2500)
            {
                await Task.Delay(20, ct).ConfigureAwait(false);
            }
            if (!_capturer.HasRealFrame || _capturer.IsPaused)
            {
                onDone(false, outputPath, 0, "wgc_capturer_not_ready");
                return;
            }

            var encoder = _preferredEncoder == "h264_nvenc" ? "h264_nvenc" : "libx264";
            var psi = new ProcessStartInfo
            {
                FileName = _ffmpegPath,
                UseShellExecute = false,
                CreateNoWindow = true,
                RedirectStandardInput = true,
                RedirectStandardError = true
            };
            var args = psi.ArgumentList;
            args.Add("-y");
            args.Add("-hide_banner");
            args.Add("-loglevel");
            args.Add("error");
            args.Add("-f");
            args.Add("rawvideo");
            args.Add("-pix_fmt");
            args.Add("bgra");
            args.Add("-s");
            args.Add($"{_width}x{_height}");
            args.Add("-r");
            args.Add(bakeFps.ToString());
            args.Add("-i");
            args.Add("pipe:0");
            args.Add("-c:v");
            args.Add(encoder);
            if (encoder == "h264_nvenc")
            {
                args.Add("-preset");
                args.Add("p4");
                args.Add("-b:v");
                args.Add("12M");
            }
            else
            {
                args.Add("-preset");
                args.Add("veryfast");
                args.Add("-crf");
                args.Add("18");
            }
            args.Add("-pix_fmt");
            args.Add("yuv420p");
            args.Add("-movflags");
            args.Add("+faststart");
            args.Add(tempOutputPath);

            proc = Process.Start(psi) ?? throw new InvalidOperationException("bake_ffmpeg_start_failed");
            var stderrTask = proc.StandardError.ReadToEndAsync(ct);
            var stdin = proc.StandardInput.BaseStream;
            var sw = Stopwatch.StartNew();
            var lastReportedPct = -1;

            for (var i = 0; i < totalFrames; i++)
            {
                ct.ThrowIfCancellationRequested();
                if (!_capturer.TryCopyLatestFrame(frameBuf))
                {
                    throw new InvalidOperationException("wgc_frame_lost");
                }
                await stdin.WriteAsync(frameBuf.AsMemory(0, frameBuf.Length), ct).ConfigureAwait(false);

                var pct = (int)((i + 1) * 100L / totalFrames);
                if (pct != lastReportedPct && (pct % 10 == 0 || pct == 100))
                {
                    lastReportedPct = pct;
                    onProgress(pct);
                }

                var targetMs = (i + 1) * (1000.0 / bakeFps);
                var delayMs = (int)(targetMs - sw.Elapsed.TotalMilliseconds);
                if (delayMs > 1)
                {
                    await Task.Delay(delayMs, ct).ConfigureAwait(false);
                }
            }

            await stdin.FlushAsync(ct).ConfigureAwait(false);
            stdin.Close();
            await proc.WaitForExitAsync(ct).ConfigureAwait(false);
            var stderr = await stderrTask.ConfigureAwait(false);

            if (proc.ExitCode != 0 || !File.Exists(tempOutputPath))
            {
                onDone(false, outputPath, 0, string.IsNullOrWhiteSpace(stderr) ? $"ffmpeg_exit_{proc.ExitCode}" : stderr.Trim());
                return;
            }

            File.Move(tempOutputPath, outputPath, overwrite: true);
            var bytes = new FileInfo(outputPath).Length;
            onDone(true, outputPath, bytes, null);
        }
        catch (Exception ex)
        {
            if (proc is not null)
            {
                try
                {
                    if (!proc.HasExited) proc.Kill(entireProcessTree: true);
                }
                catch { }
            }
            try { if (File.Exists(tempOutputPath)) File.Delete(tempOutputPath); } catch { }
            onDone(false, outputPath, 0, ex.Message);
        }
        finally
        {
            proc?.Dispose();
            lock (_bakeLock)
            {
                if (ReferenceEquals(_activeBakeCts, bakeCts)) _activeBakeCts = null;
                Interlocked.Exchange(ref _isRunning, 0);
            }
            bakeCts.Dispose();
        }
    }
}
