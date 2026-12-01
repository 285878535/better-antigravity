using System;
using System.Buffers.Binary;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Threading;
using System.Threading.Tasks;

namespace ObsidianPrism.WgcBridge;

/// <summary>
/// 封装 ffmpeg Annex-B H.264 低延迟编码管道、Access Unit 切分与最新 SPS/PPS+IDR 缓存。
/// </summary>
internal sealed class H264StreamEncoder : IDisposable
{
    private readonly string _ffmpegPath;
    private readonly int _width;
    private readonly int _height;
    private readonly int _fps;
    private readonly Stopwatch _clock = Stopwatch.StartNew();
    private readonly object _procLock = new();
    private readonly object _writeLock = new();
    private readonly object _cacheLock = new();

    private Process? _process;
    private Stream? _stdin;
    private Task? _stdoutTask;
    private CancellationTokenSource? _cts;
    private bool _disposed;
    private bool _triedFallback;
    private long _accessUnitsEmitted;

    private byte[]? _lastSps;
    private byte[]? _lastPps;
    private byte[]? _latestKeyframePacket;

    public string ActiveEncoder { get; private set; }
    public event Action<byte[], bool>? AccessUnitReady;
    public event Action<string>? EncoderFailed;

    public H264StreamEncoder(string ffmpegPath, string preferredEncoder, int width, int height, int fps)
    {
        _ffmpegPath = ffmpegPath;
        ActiveEncoder = preferredEncoder;
        _width = width;
        _height = height;
        _fps = fps;
    }

    public void Start(CancellationToken parentCt)
    {
        lock (_procLock)
        {
            if (_disposed) return;
            _cts = CancellationTokenSource.CreateLinkedTokenSource(parentCt);
            SpawnProcessLocked(ActiveEncoder);
        }
    }

    public byte[]? GetLatestKeyframePacket()
    {
        lock (_cacheLock)
        {
            return _latestKeyframePacket;
        }
    }

    public bool TryWriteFrame(byte[] bgraFrame)
    {
        lock (_writeLock)
        {
            Stream? stdin;
            Process? proc;
            lock (_procLock)
            {
                if (_disposed) return false;
                proc = _process;
                stdin = _stdin;
            }

            if (proc is null || stdin is null) return false;
            if (proc.HasExited)
            {
                return TryRecoverOrFallback(bgraFrame);
            }

            try
            {
                stdin.Write(bgraFrame, 0, bgraFrame.Length);
                stdin.Flush();
                return true;
            }
            catch
            {
                return TryRecoverOrFallback(bgraFrame);
            }
        }
    }

    private bool TryRecoverOrFallback(byte[] bgraFrame)
    {
        lock (_procLock)
        {
            if (_disposed || _cts is null || _cts.IsCancellationRequested) return false;

            if (ActiveEncoder == "h264_nvenc" && !_triedFallback && Interlocked.Read(ref _accessUnitsEmitted) == 0)
            {
                _triedFallback = true;
                ActiveEncoder = "libx264";
                KillProcessLocked();
                SpawnProcessLocked(ActiveEncoder);
            }
            else
            {
                EncoderFailed?.Invoke($"ffmpeg_encoder_exited:{ActiveEncoder}");
                return false;
            }
        }

        try
        {
            Stream? stdin;
            lock (_procLock) stdin = _stdin;
            if (stdin is null) return false;
            stdin.Write(bgraFrame, 0, bgraFrame.Length);
            stdin.Flush();
            return true;
        }
        catch
        {
            return false;
        }
    }

    private void SpawnProcessLocked(string encoder)
    {
        var psi = new ProcessStartInfo
        {
            FileName = _ffmpegPath,
            UseShellExecute = false,
            CreateNoWindow = true,
            RedirectStandardInput = true,
            RedirectStandardOutput = true,
            RedirectStandardError = true
        };

        var args = psi.ArgumentList;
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
        args.Add(_fps.ToString());
        args.Add("-i");
        args.Add("pipe:0");
        args.Add("-c:v");
        args.Add(encoder);

        if (encoder == "h264_nvenc")
        {
            args.Add("-preset");
            args.Add("p1");
            args.Add("-tune");
            args.Add("ull");
            args.Add("-rc");
            args.Add("cbr");
            args.Add("-b:v");
            args.Add("8M");
        }
        else
        {
            args.Add("-preset");
            args.Add("ultrafast");
            args.Add("-tune");
            args.Add("zerolatency");
            args.Add("-b:v");
            args.Add("6M");
        }

        args.Add("-profile:v");
        args.Add("baseline");
        args.Add("-bf");
        args.Add("0");
        args.Add("-g");
        args.Add(_fps.ToString());
        args.Add("-pix_fmt");
        args.Add("yuv420p");
        args.Add("-flush_packets");
        args.Add("1");
        args.Add("-f");
        args.Add("h264");
        args.Add("pipe:1");

        var proc = Process.Start(psi) ?? throw new InvalidOperationException("Failed to start ffmpeg process");
        proc.ErrorDataReceived += (_, e) => { if (!string.IsNullOrWhiteSpace(e.Data)) Console.Error.WriteLine($"[wgc-ffmpeg] {e.Data}"); };
        proc.BeginErrorReadLine();

        _process = proc;
        _stdin = proc.StandardInput.BaseStream;
        var stdout = proc.StandardOutput.BaseStream;
        var ct = _cts!.Token;
        _stdoutTask = Task.Run(() => ReadAnnexBStreamAsync(proc, stdout, ct), ct);
    }

    private async Task ReadAnnexBStreamAsync(Process proc, Stream stdout, CancellationToken ct)
    {
        var readBuf = new byte[262144];
        var pending = new MemoryStream(262144);
        var currentAu = new MemoryStream(262144);
        var auHasVcl = false;
        var auIsKey = false;
        var auHasSps = false;
        var auHasPps = false;

        try
        {
            while (!ct.IsCancellationRequested)
            {
                var n = await stdout.ReadAsync(readBuf.AsMemory(0, readBuf.Length), ct).ConfigureAwait(false);
                if (n <= 0) break;

                pending.Write(readBuf, 0, n);
                ConsumeCompleteNals(pending, currentAu, ref auHasVcl, ref auIsKey, ref auHasSps, ref auHasPps);
            }

            if (pending.Length > 0)
            {
                var buf = pending.GetBuffer();
                var len = (int)pending.Length;
                var start = FindStartCode(buf, 0, len, out var scLen);
                if (start >= 0)
                {
                    ProcessNalUnit(
                        buf.AsSpan(start, len - start),
                        scLen,
                        currentAu,
                        ref auHasVcl,
                        ref auIsKey,
                        ref auHasSps,
                        ref auHasPps);
                }
            }

            if (auHasVcl && currentAu.Length > 0)
            {
                FlushAccessUnit(currentAu, auIsKey, auHasSps, auHasPps);
            }
        }
        catch (OperationCanceledException)
        {
            // 正常关闭
        }
        catch
        {
            // 读取管道结束
        }
    }

    private void ConsumeCompleteNals(
        MemoryStream pending,
        MemoryStream currentAu,
        ref bool auHasVcl,
        ref bool auIsKey,
        ref bool auHasSps,
        ref bool auHasPps)
    {
        var buf = pending.GetBuffer();
        var len = (int)pending.Length;

        var firstStart = FindStartCode(buf, 0, len, out var firstScLen);
        if (firstStart < 0) return;

        var pos = firstStart;
        var scLen = firstScLen;
        while (true)
        {
            var nextStart = FindStartCode(buf, pos + scLen, len, out var nextScLen);
            if (nextStart < 0) break;

            ProcessNalUnit(
                buf.AsSpan(pos, nextStart - pos),
                scLen,
                currentAu,
                ref auHasVcl,
                ref auIsKey,
                ref auHasSps,
                ref auHasPps);

            pos = nextStart;
            scLen = nextScLen;
        }

        if (pos > 0)
        {
            var rem = len - pos;
            if (rem > 0) Buffer.BlockCopy(buf, pos, buf, 0, rem);
            pending.SetLength(rem);
        }
    }

    private void ProcessNalUnit(
        ReadOnlySpan<byte> nalWithStartCode,
        int startCodeLen,
        MemoryStream currentAu,
        ref bool auHasVcl,
        ref bool auIsKey,
        ref bool auHasSps,
        ref bool auHasPps)
    {
        if (nalWithStartCode.Length <= startCodeLen) return;

        var nalType = nalWithStartCode[startCodeLen] & 0x1F;
        var isVcl = nalType is 1 or 5;
        var isFirstSliceOfPic = isVcl && nalWithStartCode.Length > startCodeLen + 1
            && (nalWithStartCode[startCodeLen + 1] & 0x80) != 0;

        var startsNewAu = auHasVcl && (
            nalType is 9 or 7 or 8 or 6
            || isFirstSliceOfPic);

        if (startsNewAu)
        {
            FlushAccessUnit(currentAu, auIsKey, auHasSps, auHasPps);
            currentAu.SetLength(0);
            auHasVcl = false;
            auIsKey = false;
            auHasSps = false;
            auHasPps = false;
        }

        if (nalType == 7)
        {
            _lastSps = nalWithStartCode.ToArray();
            auHasSps = true;
        }
        else if (nalType == 8)
        {
            _lastPps = nalWithStartCode.ToArray();
            auHasPps = true;
        }
        else if (nalType == 5)
        {
            auIsKey = true;
            auHasVcl = true;
        }
        else if (nalType == 1)
        {
            auHasVcl = true;
        }

        currentAu.Write(nalWithStartCode);
    }

    private void FlushAccessUnit(MemoryStream currentAu, bool isKey, bool hasSps, bool hasPps)
    {
        var auLen = (int)currentAu.Length;
        if (auLen <= 0) return;

        var spsPrefix = (isKey && !hasSps) ? _lastSps : null;
        var ppsPrefix = (isKey && !hasPps) ? _lastPps : null;
        var prefixLen = (spsPrefix?.Length ?? 0) + (ppsPrefix?.Length ?? 0);

        var packet = new byte[10 + prefixLen + auLen];
        packet[0] = 0x01;
        packet[1] = (byte)(isKey ? 0x01 : 0x00);
        BinaryPrimitives.WriteUInt16LittleEndian(packet.AsSpan(2, 2), (ushort)_width);
        BinaryPrimitives.WriteUInt16LittleEndian(packet.AsSpan(4, 2), (ushort)_height);
        BinaryPrimitives.WriteUInt32LittleEndian(packet.AsSpan(6, 4), (uint)_clock.ElapsedMilliseconds);

        var offset = 10;
        if (spsPrefix is not null)
        {
            Buffer.BlockCopy(spsPrefix, 0, packet, offset, spsPrefix.Length);
            offset += spsPrefix.Length;
        }
        if (ppsPrefix is not null)
        {
            Buffer.BlockCopy(ppsPrefix, 0, packet, offset, ppsPrefix.Length);
            offset += ppsPrefix.Length;
        }
        Buffer.BlockCopy(currentAu.GetBuffer(), 0, packet, offset, auLen);

        if (isKey && (_lastSps is not null && _lastPps is not null))
        {
            lock (_cacheLock)
            {
                _latestKeyframePacket = packet;
            }
        }

        var auIdx = Interlocked.Increment(ref _accessUnitsEmitted);
        if (auIdx == 1) Console.Error.WriteLine($"[wgc-diag] first_au enc={ActiveEncoder} key={isKey} bytes={packet.Length}");
        AccessUnitReady?.Invoke(packet, isKey);
    }

    private static int FindStartCode(byte[] buf, int start, int length, out int startCodeLen)
    {
        for (var i = start; i <= length - 3; i++)
        {
            if (buf[i] == 0 && buf[i + 1] == 0)
            {
                if (buf[i + 2] == 1)
                {
                    startCodeLen = 3;
                    return i;
                }
                if (i <= length - 4 && buf[i + 2] == 0 && buf[i + 3] == 1)
                {
                    startCodeLen = 4;
                    return i;
                }
            }
        }
        startCodeLen = 0;
        return -1;
    }

    private void KillProcessLocked()
    {
        try
        {
            _stdin?.Dispose();
        }
        catch { }
        _stdin = null;

        if (_process is not null)
        {
            try
            {
                if (!_process.HasExited)
                {
                    _process.Kill(entireProcessTree: true);
                }
            }
            catch { }
            try
            {
                _process.Dispose();
            }
            catch { }
            _process = null;
        }
    }

    public void Dispose()
    {
        lock (_procLock)
        {
            if (_disposed) return;
            _disposed = true;
            _cts?.Cancel();
            KillProcessLocked();
            _cts?.Dispose();
            _cts = null;
        }
    }
}
