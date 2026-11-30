// Obsidian Prism — Channel 7 L1 WebCodecs Live Scene Stage Controller
// Streams H.264 Annex-B frames from local WGC bridge (ws://127.0.0.1:<port>/stream) into native VideoDecoder -> <canvas>,
// with instant cover <img> fade-out on first frame, strict frame.close() (0 VRAM leak), backoff reconnect,
// 33ms throttled normalized mouse passthrough and pause/resume power saving.

(function (root) {
  'use strict';
  const G = root || (typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
  if (!G) return;

  const HEADER_BYTES = 10;
  const FRAME_TYPE_VIDEO = 0x01;
  const BACKOFF_MS = [300, 600, 1200, 2400, 5000];
  const MOUSE_THROTTLE_MS = 33;
  const COVER_FADE_MS = 260;
  const CODEC_PRIMARY = 'avc1.42E01F';
  const CODEC_FALLBACK = 'avc1.640028';
  const NO_TR_ATTRS = [
    ['translate', 'no'],
    ['data-no-translate', 'true'],
    ['data-ag-localization-skip', 'true'],
    ['data-agy-no-translate', 'true'],
    ['data-antigravity-zh-skip', '1'],
    ['data-ag-no-i18n', ''],
  ];

  const isFn = (v) => typeof v === 'function';
  const clamp01 = (n) => {
    const x = Number(n);
    return Number.isFinite(x) ? (x < 0 ? 0 : x > 1 ? 1 : x) : 0.5;
  };

  function markNoTr(el) {
    if (el && isFn(el.setAttribute)) {
      for (let i = 0; i < NO_TR_ATTRS.length; i++) {
        el.setAttribute(NO_TR_ATTRS[i][0], NO_TR_ATTRS[i][1]);
      }
      el.setAttribute('data-ag-owned', '1');
    }
    return el;
  }

  function toUint8View(buf) {
    if (!buf) return null;
    if (buf instanceof Uint8Array) return buf;
    if (buf instanceof ArrayBuffer) return new Uint8Array(buf);
    if (ArrayBuffer.isView(buf)) return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
    return null;
  }

  /**
   * Parse 10-byte little-endian live scene frame header:
   * byte[0]=0x01, byte[1]=flags (bit0=key), uint16 width, uint16 height, uint32 tsMs, bytes[10..]=Annex-B payload.
   */
  function parseLiveSceneFrameHeader(buf) {
    const bytes = toUint8View(buf);
    if (!bytes || bytes.byteLength < HEADER_BYTES) return null;
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const type = view.getUint8(0);
    if (type !== FRAME_TYPE_VIDEO) return null;
    const flags = view.getUint8(1);
    const isKey = (flags & 1) !== 0;
    const width = view.getUint16(2, true);
    const height = view.getUint16(4, true);
    const tsMs = view.getUint32(6, true);
    const payload = bytes.subarray(HEADER_BYTES);
    return { type, flags, isKey, width, height, tsMs, payload };
  }

  function createLiveSceneController(opts = {}) {
    const win = opts.window || (typeof window !== 'undefined' ? window : G);
    const doc = opts.document || win?.document || (typeof document !== 'undefined' ? document : null);
    const stageEl = opts.stageEl || null;
    const liveScene = opts.liveScene && typeof opts.liveScene === 'object' ? opts.liveScene : null;
    const previewUrl = typeof opts.previewUrl === 'string' ? opts.previewUrl.trim() : '';
    const onFirstFrame = isFn(opts.onFirstFrame) ? opts.onFirstFrame : null;
    const onFrameDrawn = isFn(opts.onFrameDrawn) ? opts.onFrameDrawn : null;
    const onError = isFn(opts.onError) ? opts.onError : null;
    const WebSocketCtor = opts.WebSocketImpl || win?.WebSocket || G.WebSocket || null;
    const VideoDecoderCtor = opts.VideoDecoderImpl || win?.VideoDecoder || G.VideoDecoder || null;
    const EncodedChunkCtor = opts.EncodedVideoChunkImpl || win?.EncodedVideoChunk || G.EncodedVideoChunk || null;

    if (!doc || !stageEl || !liveScene) return null;
    const port = Number(liveScene.port);
    const token = typeof liveScene.token === 'string' ? liveScene.token.trim() : '';
    if (!Number.isInteger(port) || port <= 0 || port > 65535 || !token) return null;

    const setT = (fn, ms) => (isFn(win?.setTimeout) ? win.setTimeout(fn, ms) : setTimeout(fn, ms));
    const clrT = (id) => {
      if (id === null || id === undefined) return;
      try { (isFn(win?.clearTimeout) ? win.clearTimeout : clearTimeout)(id); } catch {}
    };
    const nowMs = () => (win?.Date && isFn(win.Date.now) ? win.Date.now() : Date.now());
    const emitError = (code, err) => {
      if (destroyed || !onError) return;
      try { onError({ code, error: String(err?.message || err || code) }); } catch {}
    };

    let destroyed = false;
    let paused = false;
    let waitingForKey = true;
    let firstFrameShown = false;
    let reconnectAttempt = 0;
    let reconnectTimer = null;
    let coverRemoveTimer = null;
    let lastMouseSentAt = 0;
    let lastFrameW = Number(liveScene.width) > 0 ? Number(liveScene.width) : 0;
    let lastFrameH = Number(liveScene.height) > 0 ? Number(liveScene.height) : 0;
    let ws = null;
    let decoder = null;
    let activeCodec = CODEC_PRIMARY;
    let decodedCount = 0;

    // 1) 封面垫底 <img>（首帧解出后无闪淡出并销毁）
    let coverEl = null;
    if (previewUrl && isFn(doc.createElement)) {
      coverEl = markNoTr(doc.createElement('img'));
      coverEl.className = 'ag-prism-wp-media ag-prism-wp-live-cover';
      coverEl.setAttribute('aria-hidden', 'true');
      coverEl.setAttribute('draggable', 'false');
      coverEl.setAttribute('alt', '');
      coverEl.setAttribute('decoding', 'async');
      coverEl.setAttribute('crossorigin', 'anonymous');
      if (coverEl.style) {
        coverEl.style.opacity = '1';
        coverEl.style.transition = `opacity ${COVER_FADE_MS}ms ease`;
      }
      coverEl.src = previewUrl;
      stageEl.appendChild(coverEl);
    }

    // 2) WebCodecs 绘制目标 <canvas>（首帧到达前保持透明）
    const canvas = markNoTr(doc.createElement('canvas'));
    canvas.className = 'ag-prism-wp-media ag-prism-wp-live-scene';
    canvas.setAttribute('aria-hidden', 'true');
    if (canvas.style) {
      canvas.style.opacity = '0';
      canvas.style.transition = `opacity ${COVER_FADE_MS}ms ease`;
    }
    stageEl.appendChild(canvas);
    const ctx = isFn(canvas.getContext) ? canvas.getContext('2d', { alpha: false }) : null;

    function removeCoverNow() {
      clrT(coverRemoveTimer);
      coverRemoveTimer = null;
      if (!coverEl) return;
      const el = coverEl;
      coverEl = null;
      try { el.removeAttribute?.('src'); el.src = ''; } catch {}
      try { el.remove?.(); } catch {}
    }

    function fadeOutCover() {
      if (!coverEl) return;
      if (coverEl.style) coverEl.style.opacity = '0';
      clrT(coverRemoveTimer);
      coverRemoveTimer = setT(() => {
        coverRemoveTimer = null;
        removeCoverNow();
      }, COVER_FADE_MS);
    }

    function handleDecodedFrame(frame) {
      if (!frame) return;
      try {
        if (destroyed) return;
        const fw = Number(frame.displayWidth || frame.codedWidth || lastFrameW || 0);
        const fh = Number(frame.displayHeight || frame.codedHeight || lastFrameH || 0);
        if (fw > 0 && fh > 0 && (canvas.width !== fw || canvas.height !== fh)) {
          canvas.width = fw;
          canvas.height = fh;
        }
        if (ctx && isFn(ctx.drawImage)) {
          ctx.drawImage(frame, 0, 0);
        }
        decodedCount += 1;
        if (!firstFrameShown) {
          firstFrameShown = true;
          if (canvas.style) canvas.style.opacity = '1';
          fadeOutCover();
          if (onFirstFrame) {
            try { onFirstFrame(canvas); } catch {}
          }
        }
        if (onFrameDrawn) {
          try { onFrameDrawn(canvas); } catch {}
        }
      } catch (err) {
        emitError('frame-draw-error', err);
      } finally {
        // 严守 0 显存泄漏：任何路径都必须立刻关闭 VideoFrame
        try { frame.close?.(); } catch {}
      }
    }

    function closeDecoder() {
      if (!decoder) return;
      const d = decoder;
      decoder = null;
      try {
        if (d.state !== 'closed' && isFn(d.close)) d.close();
      } catch {}
    }

    function configureDecoder(codec) {
      if (!VideoDecoderCtor || !EncodedChunkCtor) return false;
      closeDecoder();
      let instance = null;
      try {
        instance = new VideoDecoderCtor({
          output: handleDecodedFrame,
          error: (err) => {
            if (destroyed) return;
            waitingForKey = true;
            if (decodedCount === 0 && activeCodec === CODEC_PRIMARY) {
              activeCodec = CODEC_FALLBACK;
              if (configureDecoder(CODEC_FALLBACK)) return;
            }
            emitError('decoder-error', err);
          },
        });
        instance.configure({ codec, optimizeForLatency: true });
        decoder = instance;
        activeCodec = codec;
        return true;
      } catch (err) {
        try { instance?.close?.(); } catch {}
        return false;
      }
    }

    function ensureDecoder() {
      if (destroyed) return false;
      if (decoder && decoder.state !== 'closed') return true;
      if (!VideoDecoderCtor || !EncodedChunkCtor) {
        emitError('webcodecs-unavailable', 'VideoDecoder or EncodedVideoChunk unavailable');
        return false;
      }
      if (configureDecoder(activeCodec)) return true;
      if (activeCodec !== CODEC_FALLBACK && configureDecoder(CODEC_FALLBACK)) return true;
      emitError('decoder-configure-failed', 'Failed to configure H.264 VideoDecoder');
      return false;
    }

    function handleBinaryBuffer(rawBuf) {
      if (destroyed) return;
      const hdr = parseLiveSceneFrameHeader(rawBuf);
      if (!hdr || !hdr.payload || hdr.payload.byteLength === 0) return;
      if (hdr.width > 0) lastFrameW = hdr.width;
      if (hdr.height > 0) lastFrameH = hdr.height;
      if (waitingForKey) {
        if (!hdr.isKey) return;
        waitingForKey = false;
      }
      if (!ensureDecoder()) return;
      try {
        const chunk = new EncodedChunkCtor({
          type: hdr.isKey ? 'key' : 'delta',
          timestamp: hdr.tsMs * 1000,
          data: hdr.payload,
        });
        decoder.decode(chunk);
      } catch (err) {
        waitingForKey = true;
        emitError('decode-error', err);
      }
    }

    function sendJson(obj) {
      if (destroyed || !ws || ws.readyState !== 1) return false;
      try {
        ws.send(JSON.stringify(obj));
        return true;
      } catch {
        return false;
      }
    }

    function scheduleReconnect() {
      if (destroyed || reconnectTimer !== null) return;
      const delay = BACKOFF_MS[Math.min(reconnectAttempt, BACKOFF_MS.length - 1)];
      reconnectAttempt += 1;
      waitingForKey = true;
      reconnectTimer = setT(() => {
        reconnectTimer = null;
        if (!destroyed) connect();
      }, delay);
    }

    function connect() {
      if (destroyed) return;
      if (!WebSocketCtor) {
        emitError('websocket-unavailable', 'WebSocket unavailable');
        return;
      }
      clrT(reconnectTimer);
      reconnectTimer = null;
      if (ws) {
        try {
          ws.onopen = ws.onmessage = ws.onerror = ws.onclose = null;
          ws.close(1000, 'reconnect');
        } catch {}
        ws = null;
      }
      waitingForKey = true;
      const url = `ws://127.0.0.1:${port}/stream?token=${encodeURIComponent(token)}`;
      let sock = null;
      try {
        sock = new WebSocketCtor(url);
        sock.binaryType = 'arraybuffer';
      } catch (err) {
        emitError('ws-connect-failed', err);
        scheduleReconnect();
        return;
      }
      ws = sock;
      sock.onopen = () => {
        if (destroyed || ws !== sock) return;
        reconnectAttempt = 0;
        waitingForKey = true;
        ensureDecoder();
        if (paused) sendJson({ type: 'pause' });
      };
      sock.onmessage = (ev) => {
        if (destroyed || ws !== sock || !ev) return;
        const d = ev.data;
        if (!d || typeof d === 'string') return;
        if (typeof d.arrayBuffer === 'function' && !(d instanceof ArrayBuffer) && !ArrayBuffer.isView(d)) {
          void d.arrayBuffer().then((ab) => { if (!destroyed && ws === sock) handleBinaryBuffer(ab); }).catch(() => {});
          return;
        }
        handleBinaryBuffer(d);
      };
      sock.onerror = (err) => {
        if (destroyed || ws !== sock) return;
        emitError('ws-error', err?.message || err || 'WebSocket error');
      };
      sock.onclose = () => {
        if (destroyed || ws !== sock) return;
        ws = null;
        waitingForKey = true;
        scheduleReconnect();
      };
    }

    function sendMouse(nx, ny) {
      if (destroyed || paused || !ws || ws.readyState !== 1) return false;
      const now = nowMs();
      if (lastMouseSentAt > 0 && now - lastMouseSentAt < MOUSE_THROTTLE_MS) return false;
      lastMouseSentAt = now;
      const cx = Number(clamp01(nx).toFixed(4));
      const cy = Number(clamp01(ny).toFixed(4));
      return sendJson({ type: 'mouse', nx: cx, ny: cy });
    }

    function setPaused(nextPaused) {
      if (destroyed) return false;
      const want = Boolean(nextPaused);
      if (want === paused) return false;
      paused = want;
      return sendJson({ type: paused ? 'pause' : 'resume' });
    }

    function destroy() {
      if (destroyed) return;
      destroyed = true;
      clrT(reconnectTimer);
      reconnectTimer = null;
      removeCoverNow();
      if (ws) {
        const sock = ws;
        ws = null;
        try { sock.onopen = sock.onmessage = sock.onerror = sock.onclose = null; } catch {}
        try { sock.close(1000, 'destroy'); } catch {}
      }
      closeDecoder();
      try { canvas.width = 0; canvas.height = 0; } catch {}
      try { canvas.remove?.(); } catch {}
    }

    ensureDecoder();
    connect();

    return {
      canvas,
      getCoverEl: () => coverEl,
      isPaused: () => paused,
      isDestroyed: () => destroyed,
      hasFirstFrame: () => firstFrameShown,
      sendMouse,
      setPaused,
      destroy,
      getDebugState: () => ({
        destroyed,
        paused,
        waitingForKey,
        firstFrameShown,
        decodedCount,
        reconnectAttempt,
        codec: activeCodec,
        port,
        workshopId: String(liveScene.workshopId || ''),
      }),
    };
  }

  const exported = {
    HEADER_BYTES,
    FRAME_TYPE_VIDEO,
    BACKOFF_MS,
    MOUSE_THROTTLE_MS,
    parseLiveSceneFrameHeader,
    createLiveSceneController,
  };

  G.__agPrismWpLiveSceneStage = exported;
  if (typeof window !== 'undefined' && window !== G) window.__agPrismWpLiveSceneStage = exported;
  if (typeof module === 'object' && module.exports) module.exports = exported;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
