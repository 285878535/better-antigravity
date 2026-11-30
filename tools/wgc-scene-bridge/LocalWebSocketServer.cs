using System;
using System.Collections.Concurrent;
using System.Collections.Generic;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Net.WebSockets;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Threading;
using System.Threading.Channels;
using System.Threading.Tasks;

namespace ObsidianPrism.WgcBridge;

/// <summary>
/// 严格绑定 127.0.0.1 的 Token 鉴权 WebSocket 服务，支持视频扇出、秒开缓存与双向 JSON 指令。
/// </summary>
internal sealed class LocalWebSocketServer : IDisposable
{
    private readonly int _requestedPort;
    private readonly byte[] _expectedTokenBytes;
    private readonly Func<byte[]?> _getKeyframePacket;
    private readonly Action<double, double> _onMouse;
    private readonly Action<bool> _onPauseChanged;
    private readonly Action<string, int> _onBake;
    private readonly Action _onShutdown;

    private TcpListener? _listener;
    private CancellationTokenSource? _cts;
    private readonly ConcurrentDictionary<Guid, ClientSession> _clients = new();
    private bool _disposed;

    public int BoundPort { get; private set; }

    public LocalWebSocketServer(
        int port,
        string token,
        Func<byte[]?> getKeyframePacket,
        Action<double, double> onMouse,
        Action<bool> onPauseChanged,
        Action<string, int> onBake,
        Action onShutdown)
    {
        _requestedPort = port;
        _expectedTokenBytes = Encoding.UTF8.GetBytes(token);
        _getKeyframePacket = getKeyframePacket;
        _onMouse = onMouse;
        _onPauseChanged = onPauseChanged;
        _onBake = onBake;
        _onShutdown = onShutdown;
    }

    public void Start(CancellationToken parentCt)
    {
        _cts = CancellationTokenSource.CreateLinkedTokenSource(parentCt);
        _listener = new TcpListener(IPAddress.Loopback, _requestedPort);
        _listener.Start();
        BoundPort = ((IPEndPoint)_listener.LocalEndpoint).Port;
        _ = Task.Run(() => AcceptLoopAsync(_cts.Token), _cts.Token);
    }

    public void BroadcastVideoPacket(byte[] packet, bool isKey)
    {
        foreach (var kvp in _clients)
        {
            kvp.Value.EnqueueVideo(packet, isKey);
        }
    }

    public void BroadcastTextJson(string json)
    {
        var bytes = Encoding.UTF8.GetBytes(json);
        foreach (var kvp in _clients)
        {
            kvp.Value.EnqueueText(bytes);
        }
    }

    private async Task AcceptLoopAsync(CancellationToken ct)
    {
        while (!ct.IsCancellationRequested && _listener is not null)
        {
            try
            {
                var tcp = await _listener.AcceptTcpClientAsync(ct).ConfigureAwait(false);
                _ = Task.Run(() => HandleClientAsync(tcp, ct), ct);
            }
            catch (OperationCanceledException)
            {
                break;
            }
            catch (ObjectDisposedException)
            {
                break;
            }
            catch
            {
                // 单次连接异常不影响监听主循环
            }
        }
    }

    private async Task HandleClientAsync(TcpClient tcp, CancellationToken ct)
    {
        var clientId = Guid.NewGuid();
        WebSocket? ws = null;
        try
        {
            tcp.NoDelay = true;
            using var stream = tcp.GetStream();
            var requestText = await ReadHttpHeaderAsync(stream, ct).ConfigureAwait(false);
            if (requestText is null)
            {
                tcp.Close();
                return;
            }

            if (!TryValidateUpgradeRequest(requestText, out var wsKey, out var statusCode, out var statusText))
            {
                var errResp = Encoding.ASCII.GetBytes($"HTTP/1.1 {statusCode} {statusText}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n");
                await stream.WriteAsync(errResp, ct).ConfigureAwait(false);
                tcp.Close();
                return;
            }

            var acceptKey = ComputeWebSocketAccept(wsKey);
            var okResp = Encoding.ASCII.GetBytes(
                "HTTP/1.1 101 Switching Protocols\r\n" +
                "Upgrade: websocket\r\n" +
                "Connection: Upgrade\r\n" +
                $"Sec-WebSocket-Accept: {acceptKey}\r\n\r\n");
            await stream.WriteAsync(okResp, ct).ConfigureAwait(false);
            await stream.FlushAsync(ct).ConfigureAwait(false);

            ws = WebSocket.CreateFromStream(stream, isServer: true, subProtocol: null, keepAliveInterval: TimeSpan.FromSeconds(15));
            var session = new ClientSession(ws);
            _clients[clientId] = session;

            // 秒开缓存：新客户端连上立刻下发最新 SPS/PPS+IDR
            var cachedIdr = _getKeyframePacket();
            if (cachedIdr is not null)
            {
                session.EnqueueVideo(cachedIdr, isKey: true);
            }

            using var sessionCts = CancellationTokenSource.CreateLinkedTokenSource(ct);
            var sendTask = session.RunSendLoopAsync(sessionCts.Token);
            var recvTask = RunReceiveLoopAsync(ws, sessionCts.Token);
            await Task.WhenAny(sendTask, recvTask).ConfigureAwait(false);
            sessionCts.Cancel();
            await Task.WhenAll(IgnoreErrors(sendTask), IgnoreErrors(recvTask)).ConfigureAwait(false);
        }
        catch
        {
            // 客户端断开连接
        }
        finally
        {
            _clients.TryRemove(clientId, out _);
            ws?.Dispose();
            tcp.Dispose();
        }
    }

    private async Task RunReceiveLoopAsync(WebSocket ws, CancellationToken ct)
    {
        var buffer = new byte[16384];
        using var msgBuf = new MemoryStream();

        while (!ct.IsCancellationRequested && ws.State == WebSocketState.Open)
        {
            var res = await ws.ReceiveAsync(buffer.AsMemory(0, buffer.Length), ct).ConfigureAwait(false);
            if (res.MessageType == WebSocketMessageType.Close)
            {
                if (ws.State == WebSocketState.CloseReceived)
                {
                    await ws.CloseOutputAsync(WebSocketCloseStatus.NormalClosure, "bye", CancellationToken.None).ConfigureAwait(false);
                }
                break;
            }

            if (res.MessageType != WebSocketMessageType.Text) continue;
            if (msgBuf.Length + res.Count > 65536)
            {
                msgBuf.SetLength(0);
                continue;
            }

            msgBuf.Write(buffer, 0, res.Count);
            if (!res.EndOfMessage) continue;

            var json = Encoding.UTF8.GetString(msgBuf.GetBuffer(), 0, (int)msgBuf.Length);
            msgBuf.SetLength(0);
            DispatchClientCommand(json);
        }
    }

    private void DispatchClientCommand(string json)
    {
        try
        {
            using var doc = JsonDocument.Parse(json);
            var root = doc.RootElement;
            if (!root.TryGetProperty("type", out var typeProp)) return;
            var type = typeProp.GetString();

            switch (type)
            {
                case "mouse":
                    if (root.TryGetProperty("nx", out var nxProp) && root.TryGetProperty("ny", out var nyProp))
                    {
                        _onMouse(nxProp.GetDouble(), nyProp.GetDouble());
                    }
                    break;
                case "pause":
                    _onPauseChanged(true);
                    break;
                case "resume":
                    _onPauseChanged(false);
                    break;
                case "bake":
                {
                    var outputPath = root.TryGetProperty("outputPath", out var outProp) ? (outProp.GetString() ?? string.Empty) : string.Empty;
                    var duration = root.TryGetProperty("durationSec", out var durProp) ? durProp.GetInt32() : 15;
                    _onBake(outputPath, duration);
                    break;
                }
                case "shutdown":
                    _onShutdown();
                    break;
            }
        }
        catch
        {
            // 忽略畸形指令 JSON
        }
    }

    private static async Task<string?> ReadHttpHeaderAsync(NetworkStream stream, CancellationToken ct)
    {
        var buf = new byte[8192];
        var total = 0;
        while (total < buf.Length)
        {
            var n = await stream.ReadAsync(buf.AsMemory(total, buf.Length - total), ct).ConfigureAwait(false);
            if (n <= 0) return null;
            total += n;
            var str = Encoding.ASCII.GetString(buf, 0, total);
            var idx = str.IndexOf("\r\n\r\n", StringComparison.Ordinal);
            if (idx >= 0) return str[..idx];
        }
        return null;
    }

    private bool TryValidateUpgradeRequest(string rawHeader, out string wsKey, out int statusCode, out string statusText)
    {
        wsKey = string.Empty;
        statusCode = 400;
        statusText = "Bad Request";

        var lines = rawHeader.Split("\r\n", StringSplitOptions.RemoveEmptyEntries);
        if (lines.Length == 0) return false;

        var reqParts = lines[0].Split(' ', StringSplitOptions.RemoveEmptyEntries);
        if (reqParts.Length < 2 || !string.Equals(reqParts[0], "GET", StringComparison.OrdinalIgnoreCase))
        {
            statusCode = 405;
            statusText = "Method Not Allowed";
            return false;
        }

        var target = reqParts[1];
        var qIdx = target.IndexOf('?');
        var path = qIdx >= 0 ? target[..qIdx] : target;
        var query = qIdx >= 0 ? target[(qIdx + 1)..] : string.Empty;
        if (!string.Equals(path, "/stream", StringComparison.Ordinal))
        {
            statusCode = 404;
            statusText = "Not Found";
            return false;
        }

        var headers = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
        for (var i = 1; i < lines.Length; i++)
        {
            var colon = lines[i].IndexOf(':');
            if (colon <= 0) continue;
            headers[lines[i][..colon].Trim()] = lines[i][(colon + 1)..].Trim();
        }

        if (!headers.TryGetValue("Host", out var host) || !IsAllowedLoopbackHost(host))
        {
            statusCode = 403;
            statusText = "Forbidden";
            return false;
        }

        if (headers.TryGetValue("Origin", out var origin) && !IsAllowedOrigin(origin))
        {
            statusCode = 403;
            statusText = "Forbidden";
            return false;
        }

        var token = ExtractQueryParam(query, "token");
        if (string.IsNullOrEmpty(token))
        {
            statusCode = 401;
            statusText = "Unauthorized";
            return false;
        }
        var tokenBytes = Encoding.UTF8.GetBytes(token);
        if (tokenBytes.Length != _expectedTokenBytes.Length
            || !CryptographicOperations.FixedTimeEquals(tokenBytes, _expectedTokenBytes))
        {
            statusCode = 401;
            statusText = "Unauthorized";
            return false;
        }

        if (!headers.TryGetValue("Upgrade", out var upgrade) || !string.Equals(upgrade, "websocket", StringComparison.OrdinalIgnoreCase)
            || !headers.TryGetValue("Sec-WebSocket-Key", out var key) || string.IsNullOrWhiteSpace(key))
        {
            return false;
        }

        wsKey = key;
        statusCode = 101;
        statusText = "Switching Protocols";
        return true;
    }

    private bool IsAllowedLoopbackHost(string host)
    {
        if (string.IsNullOrWhiteSpace(host)) return false;
        var h = host.Trim();
        return h.Equals($"127.0.0.1:{BoundPort}", StringComparison.OrdinalIgnoreCase)
            || h.Equals($"localhost:{BoundPort}", StringComparison.OrdinalIgnoreCase)
            || h.Equals($"[::1]:{BoundPort}", StringComparison.OrdinalIgnoreCase)
            || h.Equals("127.0.0.1", StringComparison.OrdinalIgnoreCase)
            || h.Equals("localhost", StringComparison.OrdinalIgnoreCase)
            || h.Equals("[::1]", StringComparison.OrdinalIgnoreCase);
    }

    private static bool IsAllowedOrigin(string origin)
    {
        if (string.IsNullOrWhiteSpace(origin)) return false;
        if (string.Equals(origin.Trim(), "null", StringComparison.OrdinalIgnoreCase)) return false;
        if (!Uri.TryCreate(origin.Trim(), UriKind.Absolute, out var uri)) return false;

        var scheme = uri.Scheme.ToLowerInvariant();
        if (scheme is "vscode-file" or "app" or "plugin" or "chrome-extension")
        {
            return true;
        }
        if (scheme is "http" or "https")
        {
            var host = uri.Host.Trim().TrimStart('[').TrimEnd(']');
            return host.Equals("127.0.0.1", StringComparison.OrdinalIgnoreCase)
                || host.Equals("localhost", StringComparison.OrdinalIgnoreCase)
                || host.Equals("::1", StringComparison.OrdinalIgnoreCase);
        }
        return false;
    }

    private static string? ExtractQueryParam(string query, string key)
    {
        if (string.IsNullOrEmpty(query)) return null;
        foreach (var pair in query.Split('&', StringSplitOptions.RemoveEmptyEntries))
        {
            var eq = pair.IndexOf('=');
            if (eq <= 0) continue;
            if (string.Equals(pair[..eq], key, StringComparison.Ordinal))
            {
                return Uri.UnescapeDataString(pair[(eq + 1)..]);
            }
        }
        return null;
    }

    private static string ComputeWebSocketAccept(string key)
    {
        const string wsGuid = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11";
        var hash = SHA1.HashData(Encoding.ASCII.GetBytes(key.Trim() + wsGuid));
        return Convert.ToBase64String(hash);
    }

    private static async Task IgnoreErrors(Task t)
    {
        try { await t.ConfigureAwait(false); } catch { }
    }

    public void Dispose()
    {
        if (_disposed) return;
        _disposed = true;
        _cts?.Cancel();
        try { _listener?.Stop(); } catch { }
        foreach (var kvp in _clients)
        {
            kvp.Value.Complete();
        }
        _clients.Clear();
        _cts?.Dispose();
    }

    private sealed class ClientSession
    {
        private readonly WebSocket _ws;
        private readonly Channel<(byte[] Payload, WebSocketMessageType Kind)> _queue =
            Channel.CreateBounded<(byte[], WebSocketMessageType)>(new BoundedChannelOptions(16)
            {
                FullMode = BoundedChannelFullMode.DropOldest,
                SingleReader = true,
                SingleWriter = false
            });

        public ClientSession(WebSocket ws)
        {
            _ws = ws;
        }

        public void EnqueueVideo(byte[] packet, bool isKey)
        {
            _queue.Writer.TryWrite((packet, WebSocketMessageType.Binary));
        }

        public void EnqueueText(byte[] utf8Json)
        {
            _queue.Writer.TryWrite((utf8Json, WebSocketMessageType.Text));
        }

        public void Complete()
        {
            _queue.Writer.TryComplete();
        }

        public async Task RunSendLoopAsync(CancellationToken ct)
        {
            await foreach (var item in _queue.Reader.ReadAllAsync(ct).ConfigureAwait(false))
            {
                if (_ws.State != WebSocketState.Open) break;
                await _ws.SendAsync(item.Payload.AsMemory(), item.Kind, endOfMessage: true, ct).ConfigureAwait(false);
            }
        }
    }
}
