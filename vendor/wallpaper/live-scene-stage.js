// Obsidian Prism - Ch7 L1 WebCodecs Live Scene Stage Controller
(function (root) {
  'use strict';
  const G = root || (typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
  if (!G) return;

  const HEADER_BYTES = 10;
  const FRAME_TYPE_VIDEO = 0x01;
  const BACKOFF_MS = [300, 600, 1200, 2400, 5000];
  const MOUSE_THROTTLE_MS = 8;
  const GEOM_CACHE_TTL_MS = 100;
  const COVER_FADE_MS = 260;
  const HOT_SWITCH_GUARD_MS = 2500;
  const INTERACTION_HOLD_MS = 200;
  const MICA_WORKER_INTERVAL_MS = 360;
  const CODEC_PRIMARY = 'avc1.42E01F';
  const CODEC_FALLBACK = 'avc1.640028';
  const NO_TR_ATTRS = [['translate', 'no'], ['data-no-translate', 'true'], ['data-ag-localization-skip', 'true'], ['data-agy-no-translate', 'true'], ['data-antigravity-zh-skip', '1'], ['data-ag-no-i18n', ''], ['data-ag-owned', '1']];

  const isFn = (v) => typeof v === 'function';
  const clamp01 = (n) => { const x = Number(n); return Number.isFinite(x) ? (x < 0 ? 0 : x > 1 ? 1 : x) : 0.5; };
  const readStyleProp = (st, camel, kebab) => st?.[camel] || st?.getPropertyValue?.(kebab) || '';

  function parsePosAxis(tok, defP) {
    if (!tok) return { p: defP, l: 0 };
    const s = String(tok).trim().toLowerCase();
    if (s === 'left' || s === 'top') return { p: 0, l: 0 };
    if (s === 'center') return { p: 0.5, l: 0 };
    if (s === 'right' || s === 'bottom') return { p: 1, l: 0 };
    if (s.startsWith('calc(') && s.endsWith(')')) {
      let p = 0, l = 0, m;
      const body = s.slice(5, -1).replace(/\s+/g, '').replace(/\+-/g, '-').replace(/--/g, '+');
      const re = /([+-]?\d*\.?\d+(?:e[+-]?\d+)?)(%|px)?/gi;
      while ((m = re.exec(body)) !== null) {
        if (!m[0]) break;
        const v = Number(m[1]);
        if (Number.isFinite(v)) { if (m[2] === '%') p += v / 100; else l += v; }
      }
      return { p, l };
    }
    const pm = /^([+-]?\d*\.?\d+(?:e[+-]?\d+)?)(%|px)?$/i.exec(s);
    if (!pm) return { p: defP, l: 0 };
    const v = Number(pm[1]);
    return !Number.isFinite(v) ? { p: defP, l: 0 } : (pm[2] === '%' ? { p: v / 100, l: 0 } : { p: 0, l: v });
  }

  function parseObjectPosition(rawPos) {
    const str = typeof rawPos === 'string' ? rawPos.trim() : '';
    if (!str) return { px: 0.5, lx: 0, py: 0.5, ly: 0 };
    const tokens = [];
    let cur = '', depth = 0;
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      if (ch === '(') depth += 1;
      else if (ch === ')' && depth > 0) depth -= 1;
      if (depth === 0 && /\s/.test(ch)) { if (cur) { tokens.push(cur); cur = ''; } } else cur += ch;
    }
    if (cur) tokens.push(cur);
    let t0 = tokens[0] || '', t1 = tokens[1] || '';
    if (tokens.length === 1 && /^(?:top|bottom)$/i.test(t0)) { t1 = t0; t0 = 'center'; }
    else if (tokens.length >= 2 && /^(?:top|bottom)$/i.test(t0) && /^(?:left|right)$/i.test(t1)) { const tmp = t0; t0 = t1; t1 = tmp; }
    const ax = parsePosAxis(t0, 0.5), ay = parsePosAxis(t1, 0.5);
    return { px: ax.p, lx: ax.l, py: ay.p, ly: ay.l };
  }

  function resolveCanvasRect(rect, canvasEl, wOverride) {
    let bw = rect ? (Number.isFinite(Number(rect.width)) ? Number(rect.width) : (Number(rect.right) - Number(rect.left))) : 0;
    let bh = rect ? (Number.isFinite(Number(rect.height)) ? Number(rect.height) : (Number(rect.bottom) - Number(rect.top))) : 0;
    if (Number.isFinite(bw) && Number.isFinite(bh) && bw > 0 && bh > 0) {
      return { left: Number(rect?.left) || 0, top: Number(rect?.top) || 0, width: bw, height: bh };
    }
    const w = wOverride || canvasEl?.ownerDocument?.defaultView || (typeof window !== 'undefined' ? window : G);
    bw = Number(w?.innerWidth) || 0; bh = Number(w?.innerHeight) || 0;
    return (Number.isFinite(bw) && Number.isFinite(bh) && bw > 0 && bh > 0) ? { left: 0, top: 0, width: bw, height: bh } : null;
  }

  function mapClientPointToSceneNormalized(clientX, clientY, canvasEl, srcWidth, srcHeight, geomOverride) {
    const g = geomOverride && typeof geomOverride === 'object' ? geomOverride : null;
    const box = resolveCanvasRect(g?.rect || canvasEl?.getBoundingClientRect?.(), canvasEl, null);
    if (!box) return { nx: 0.5, ny: 0.5 };
    const lx = Number(clientX) - box.left, ly = Number(clientY) - box.top;
    const sw = Number(srcWidth) > 0 ? Number(srcWidth) : (Number(canvasEl?.width) || 0);
    const sh = Number(srcHeight) > 0 ? Number(srcHeight) : (Number(canvasEl?.height) || 0);
    if (sw <= 0 || sh <= 0) return { nx: clamp01(lx / box.width), ny: clamp01(ly / box.height) };
    const st = g?.style || canvasEl?.ownerDocument?.defaultView?.getComputedStyle?.(canvasEl) || G?.getComputedStyle?.(canvasEl) || canvasEl?.style || {};
    const fit = String(g?.objectFit || readStyleProp(st, 'objectFit', 'object-fit') || 'cover').trim().toLowerCase();
    const pos = g?.pos || parseObjectPosition(g?.objectPosition || readStyleProp(st, 'objectPosition', 'object-position') || '50% 50%');
    let renW = box.width, renH = box.height;
    if (fit === 'contain') { const s = Math.min(box.width / sw, box.height / sh); renW = sw * s; renH = sh * s; }
    else if (fit === 'none') { renW = sw; renH = sh; }
    else if (fit === 'scale-down') { const s = Math.min(1, box.width / sw, box.height / sh); renW = sw * s; renH = sh * s; }
    else if (fit !== 'fill') { const s = Math.max(box.width / sw, box.height / sh); renW = sw * s; renH = sh * s; }
    const dx = (box.width - renW) * pos.px + pos.lx, dy = (box.height - renH) * pos.py + pos.ly;
    return { nx: renW > 0 ? clamp01((lx - dx) / renW) : 0.5, ny: renH > 0 ? clamp01((ly - dy) / renH) : 0.5 };
  }

  function markNoTr(el) {
    if (el && isFn(el.setAttribute)) for (let i = 0; i < NO_TR_ATTRS.length; i++) el.setAttribute(NO_TR_ATTRS[i][0], NO_TR_ATTRS[i][1]);
    return el;
  }

  function toUint8View(buf) {
    if (!buf) return null;
    if (buf instanceof Uint8Array) return buf;
    if (buf instanceof ArrayBuffer) return new Uint8Array(buf);
    if (ArrayBuffer.isView(buf)) return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
    return null;
  }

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

  // Compact inline Blob Worker source (pure static string)
  const LIVE_SCENE_WORKER_SRC = [
    "'use strict';",
    "var H=10,TV=1,BO=[300,600,1200,2400,5000],C1='avc1.42E01F',C2='avc1.640028';",
    "var cv=null,bCtx=null,c2d=null,m1=null,mx1=null,m2=null,mx2=null,d1=null,dx1=null;",
    "var ws=null,dec=null,ac=C1,port=0,tok='',lw=0,lh=0,dead=0,pa=0,th=0,bf=60,tf=30,wk=1,fs=0,hs=0,swg=0,sq=0,stSq=0,sqQ=[],ra=0,rt=null,dc=0,mInt=360,lMica=0,bBusy=0;",
    "var pm=(o,tr)=>{try{tr?self.postMessage(o,tr):self.postMessage(o)}catch{}};",
    "var nw=()=>typeof performance!=='undefined'&&performance.now?performance.now():Date.now();",
    "var clT=()=>{if(rt!==null){try{clearTimeout(rt)}catch{}rt=null}};",
    "var clD=()=>{sqQ.length=0;if(!dec)return;var d=dec;dec=null;try{if(d.state!=='closed'&&d.close)d.close()}catch{}};",
    "var clW=(r)=>{if(!ws)return;var s=ws;ws=null;try{s.onopen=s.onmessage=s.onerror=s.onclose=null;s.close(1000,r||'close')}catch{}};",
    "var snd=(o)=>{if(dead||!ws||ws.readyState!==1)return 0;try{ws.send(JSON.stringify(o));return 1}catch{return 0}};",
    "var fb=(r)=>{if(dead)return;dead=1;clT();clW('fallback');clD();pm({type:'fallback',reason:String(r||'worker-error')});try{self.close&&self.close()}catch{}};",
    "var needShow=(fSeq)=>!fs||(hs&&!swg&&fSeq>=sq);",
    "var mkC=(c,x,w,h)=>c?[c,x]:[(c=new OffscreenCanvas(w,h)),(x=c.getContext('2d',{willReadFrequently:true}),x&&(x.imageSmoothingEnabled=true),x)];",
    "var smpPx=(fr,isD)=>{if(dead||typeof OffscreenCanvas!=='function')return null;try{var s=mkC(m1,mx1,240,135);m1=s[0];mx1=s[1];var t=isD?mkC(d1,dx1,64,36):mkC(m2,mx2,30,17);if(isD){d1=t[0];dx1=t[1]}else{m2=t[0];mx2=t[1]}if(!mx1||!t[1])return null;var w=isD?64:30,h=isD?36:17;mx1.clearRect(0,0,240,135);mx1.drawImage(fr,0,0,240,135);t[1].clearRect(0,0,w,h);t[1].drawImage(m1,0,0,w,h);var im=t[1].getImageData(0,0,w,h),dt=im&&im.data;if(!dt||dt.length<16)return null;var ab=dt.byteOffset===0&&dt.byteLength===dt.buffer.byteLength?dt.buffer:dt.buffer.slice(dt.byteOffset,dt.byteOffset+dt.byteLength);return{ab:ab,w:im.width||w,h:im.height||h}}catch{return null}};",
    "var smpMica=(fr)=>{var n=nw();if(dead||pa||swg||(lMica>0&&(th||n-lMica<mInt)))return;var r=smpPx(fr,0);if(r){lMica=n;pm({type:'mica',rgba:r.ab,width:r.w,height:r.h},[r.ab])}};",
    "var nShow=(fw,fh,fSeq,dna)=>{dc+=1;if(needShow(fSeq)){fs=1;hs=0;var o={type:'first_frame',width:fw,height:fh,switchSeq:fSeq};if(dna&&dna.ab){o.dnaRgba=dna.ab;o.dnaWidth=dna.w;o.dnaHeight=dna.h}pm(o)}};",
    "var onFr=(fr)=>{if(!fr)return;var fSeq=sqQ.length?sqQ.shift():sq;if(dead||swg||fSeq<sq){try{fr.close&&fr.close()}catch{}return}var fw=Number(fr.displayWidth||fr.codedWidth||lw||0),fh=Number(fr.displayHeight||fr.codedHeight||lh||0);try{if(fw>0&&fh>0&&cv&&(cv.width!==fw||cv.height!==fh)){cv.width=fw;cv.height=fh}}catch{}var dna=needShow(fSeq)?smpPx(fr,1):null;smpMica(fr);if(bCtx&&typeof createImageBitmap==='function'){if(bBusy){try{fr.close&&fr.close()}catch{}return}bBusy=1;var p;try{p=createImageBitmap(fr)}catch(e){bBusy=0;try{fr.close&&fr.close()}catch{}return}p.then((bmp)=>{bBusy=0;try{if(!dead&&bCtx&&!swg&&fSeq>=sq){bCtx.transferFromImageBitmap(bmp);nShow(fw,fh,fSeq,dna)}else if(bmp&&bmp.close)bmp.close()}catch{try{bmp&&bmp.close&&bmp.close()}catch{}}finally{try{fr.close&&fr.close()}catch{}}},()=>{bBusy=0;try{fr.close&&fr.close()}catch{}});return}try{if(c2d&&c2d.drawImage&&!swg&&fSeq>=sq){c2d.drawImage(fr,0,0);nShow(fw,fh,fSeq,dna)}}catch(e){pm({type:'error',code:'frame-draw-error',error:String(e&&e.message||e)})}finally{try{fr.close&&fr.close()}catch{}}};",
    "var cfgD=(c)=>{if(typeof VideoDecoder!=='function'||typeof EncodedVideoChunk!=='function')return 0;clD();var d=null;try{d=new VideoDecoder({output:onFr,error:(e)=>{if(dead)return;wk=1;sqQ.length=0;if(dc===0&&ac===C1){ac=C2;if(cfgD(C2))return}pm({type:'error',code:'decoder-error',error:String(e&&e.message||e)})}});d.configure({codec:c,optimizeForLatency:true});dec=d;ac=c;return 1}catch{try{d&&d.close&&d.close()}catch{}return 0}};",
    "var ensD=()=>{if(dead)return 0;if(dec&&dec.state!=='closed')return 1;if(cfgD(ac))return 1;if(ac!==C2&&cfgD(C2))return 1;fb('worker-decoder-configure-failed');return 0};",
    "var onBin=(raw)=>{if(dead||!raw)return;var b=raw instanceof Uint8Array?raw:raw instanceof ArrayBuffer?new Uint8Array(raw):ArrayBuffer.isView(raw)?new Uint8Array(raw.buffer,raw.byteOffset,raw.byteLength):null;if(!b||b.byteLength<H)return;var dv=new DataView(b.buffer,b.byteOffset,b.byteLength);if(dv.getUint8(0)!==TV)return;var fl=dv.getUint8(1),ik=(fl&1)!==0,w=dv.getUint16(2,true),h=dv.getUint16(4,true),ts=dv.getUint32(6,true),pl=b.subarray(H);if(!pl.byteLength)return;if(w>0)lw=w;if(h>0)lh=h;if(wk){if(!ik)return;wk=0}if(!ik&&dec&&Number(dec.decodeQueueSize)>=2){wk=1;return}if(!ensD())return;var sSeq=sq;sqQ.push(sSeq);try{dec.decode(new EncodedVideoChunk({type:ik?'key':'delta',timestamp:ts*1000,data:pl}))}catch(e){sqQ.pop();wk=1;pm({type:'error',code:'decode-error',error:String(e&&e.message||e)})}};",
    "var schR=()=>{if(dead||rt!==null)return;var d=BO[Math.min(ra,BO.length-1)];ra+=1;wk=1;rt=setTimeout(()=>{rt=null;if(!dead)conn()},d)};",
    "var conn=()=>{if(dead)return;clT();clW('reconnect');wk=1;var u='ws://127.0.0.1:'+port+'/stream?token='+encodeURIComponent(tok),s=null;try{s=new WebSocket(u);s.binaryType='arraybuffer'}catch(e){pm({type:'error',code:'ws-connect-failed',error:String(e&&e.message||e)});schR();return}ws=s;s.onopen=()=>{if(dead||ws!==s)return;ra=0;wk=1;ensD();if(pa)snd({type:'pause'});if(th)snd({type:'throttle',fps:tf})};s.onmessage=(ev)=>{if(dead||ws!==s||!ev)return;var d=ev.data;if(!d)return;if(typeof d==='string'){try{var m=JSON.parse(d);if(m&&m.type==='scene_state'){var ms=Number(m.switchSeq)||0;if(!ms||!sq||ms>=sq){if(m.status==='switching'){swg=1;if(ms>0)sq=ms;if(!ms||ms>=stSq)stSq=0}else if(m.status==='streaming'){swg=0;if(ms>0){sq=ms;if(ms>stSq)stSq=ms}if(pa)snd({type:'pause'});if(th)snd({type:'throttle',fps:tf})}}pm({type:'scene_state',workshopId:m.workshopId,switchSeq:m.switchSeq,status:m.status})}else if(m&&m.type==='scene_switched'){var ss=Number(m.switchSeq)||0;if(m.ok===false&&(!ss||ss>=sq)){swg=0;pm({type:'scene_switched',ok:false,switchSeq:ss,error:m.error||''})}}}catch{}return}if(typeof d.arrayBuffer==='function'&&!(d instanceof ArrayBuffer)&&!ArrayBuffer.isView(d)){d.arrayBuffer().then((ab)=>{if(!dead&&ws===s)onBin(ab)},()=>{});return}onBin(d)};s.onerror=(e)=>{if(!dead&&ws===s)pm({type:'error',code:'ws-error',error:String(e&&e.message||e||'ws-error')})};s.onclose=()=>{if(dead||ws!==s)return;ws=null;wk=1;schR()}};",
    "self.onmessage=(ev)=>{var m=ev&&ev.data;if(!m||dead)return;var tp=m.type;if(tp==='init'){if(typeof WebSocket!=='function'||typeof VideoDecoder!=='function'||typeof EncodedVideoChunk!=='function')return fb('worker-webcodecs-unavailable');cv=m.canvas;port=Number(m.port)||0;tok=String(m.token||'');lw=Number(m.width)||0;lh=Number(m.height)||0;pa=!!m.paused;th=!!m.throttled;bf=Number(m.baseFps)>0?Math.min(60,Math.max(1,Math.round(Number(m.baseFps)))):60;tf=Math.min(30,bf);sq=Number(m.switchSeq)||0;mInt=Number(m.micaIntervalMs)>0?Number(m.micaIntervalMs):360;if(!cv||!cv.getContext)return fb('worker-canvas-missing');if(typeof createImageBitmap==='function'){try{bCtx=cv.getContext('bitmaprenderer')||null}catch{bCtx=null}}if(!bCtx){try{c2d=cv.getContext('2d',{alpha:false})||null}catch{c2d=null}}if(!bCtx&&!c2d)return fb('worker-context-unavailable');if(!ensD())return;conn();return}if(tp==='pause'){pa=1;snd({type:'pause'});return}if(tp==='resume'){pa=0;snd({type:'resume'});return}if(tp==='throttle'){var fps=Math.max(1,Math.min(60,Number(m.fps)||bf));th=fps<bf?1:0;snd({type:'throttle',fps:fps});return}if(tp==='mouse'){if(!pa)snd({type:'mouse',nx:m.nx,ny:m.ny});return}if(tp==='hot_switch'){sq=Number(m.switchSeq)||0;hs=1;swg=(sq>0&&stSq>=sq)?0:1;wk=1;lMica=0;sqQ.length=0;if(dec){var ok=0;if(dec.state!=='closed'&&dec.reset){try{dec.reset();dec.configure({codec:ac,optimizeForLatency:true});ok=1}catch{}}if(!ok){clD();if(ws)ensD()}}return}if(tp==='clear_switch_guard'){swg=0;return}if(tp==='destroy'){dead=1;clT();clW('destroy');clD();try{if(m1)m1.width=m1.height=0;if(m2)m2.width=m2.height=0;if(d1)d1.width=d1.height=0;if(cv)cv.width=cv.height=0}catch{}m1=mx1=m2=mx2=d1=dx1=cv=bCtx=c2d=null;try{self.close&&self.close()}catch{}}};",
  ].join('');

  function createLiveSceneController(opts = {}) {
    const win = opts.window || (typeof window !== 'undefined' ? window : G);
    const doc = opts.document || win?.document || (typeof document !== 'undefined' ? document : null);
    const stageEl = opts.stageEl || null;
    const liveScene = opts.liveScene && typeof opts.liveScene === 'object' ? opts.liveScene : null;
    const previewUrl = typeof opts.previewUrl === 'string' ? opts.previewUrl.trim() : '';
    const onFirstFrame = isFn(opts.onFirstFrame) ? opts.onFirstFrame : null;
    const onFrameDrawn = isFn(opts.onFrameDrawn) ? opts.onFrameDrawn : null;
    const onMicaPixels = isFn(opts.onMicaPixels) ? opts.onMicaPixels : null;
    const onCanvasSwap = isFn(opts.onCanvasSwap) ? opts.onCanvasSwap : null;
    const onSceneState = isFn(opts.onSceneState) ? opts.onSceneState : null;
    const onError = isFn(opts.onError) ? opts.onError : null;
    const WebSocketCtor = opts.WebSocketImpl || win?.WebSocket || G.WebSocket || null;
    const VideoDecoderCtor = opts.VideoDecoderImpl || win?.VideoDecoder || G.VideoDecoder || null;
    const EncodedChunkCtor = opts.EncodedVideoChunkImpl || win?.EncodedVideoChunk || G.EncodedVideoChunk || null;
    const WorkerCtor = opts.WorkerImpl || win?.Worker || G.Worker || null;
    const BlobCtor = opts.BlobImpl || win?.Blob || G.Blob || null;
    const UrlApi = opts.UrlApi || win?.URL || G.URL || null;
    const OffscreenCtor = opts.OffscreenCanvasImpl || win?.OffscreenCanvas || G.OffscreenCanvas || null;
    const hasMainMocks = Boolean(opts.WebSocketImpl || opts.VideoDecoderImpl || opts.EncodedVideoChunkImpl);

    if (!doc || !stageEl || !liveScene) return null;
    const port = Number(liveScene.port);
    const token = typeof liveScene.token === 'string' ? liveScene.token.trim() : '';
    if (!Number.isInteger(port) || port <= 0 || port > 65535 || !token) return null;
    const baseFps = Math.max(1, Math.min(60, Math.round(Number(liveScene.fps) || 60)));
    const throttleFps = Math.min(30, baseFps);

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
    const isDomStreaming = () => {
      const bus = win?.__agDomBus || win?.__agPrismDomBus || G.__agDomBus || G.__agPrismDomBus || null;
      if (isFn(bus?.isStreaming)) {
        try { if (bus.isStreaming()) return true; } catch {}
      }
      return doc.documentElement?.getAttribute?.('data-ag-cs-stream-active') === '1';
    };

    let destroyed = false;
    let paused = false;
    let throttled = false;
    let interactionActive = false;
    let interactionTimer = null;
    let waitingForKey = true;
    let firstFrameShown = false;
    let hotSwitchPending = false;
    let switchingGuard = false;
    let hotSwitchGuardTimer = null;
    let activeSwitchSeq = Number(liveScene.switchSeq) || 0;
    let lastStreamingSeq = 0;
    let workshopId = String(liveScene.workshopId || '');
    let sceneStatus = 'streaming';
    let reconnectAttempt = 0;
    let reconnectTimer = null;
    let coverRemoveTimer = null;
    let lastMouseSentAt = 0, pendingMouse = null, mouseTrailingTimer = null;
    let lastFrameW = Number(liveScene.width) > 0 ? Number(liveScene.width) : 0;
    let lastFrameH = Number(liveScene.height) > 0 ? Number(liveScene.height) : 0;
    let ws = null;
    let decoder = null;
    const chunkSeqQueue = [];
    let activeCodec = CODEC_PRIMARY;
    let decodedCount = 0;
    let worker = null;
    let workerUrl = '';
    let workerMode = false;
    let interactBound = false;
    let geomCache = null;
    let geomDirty = true;
    const invalidateGeometry = () => { geomDirty = true; };

    const setCv = (cv, o) => { if (cv.style) { cv.style.opacity = o ? '1' : '0'; cv.style.transition = `opacity ${COVER_FADE_MS}ms ease`; } return cv; };
    const createCoverEl = (url, above) => {
      if (!url || !isFn(doc.createElement)) return null;
      const el = markNoTr(doc.createElement('img'));
      el.className = 'ag-prism-wp-media ag-prism-wp-live-cover';
      for (const [k, v] of [['aria-hidden', 'true'], ['draggable', 'false'], ['alt', ''], ['decoding', 'async'], ['crossorigin', 'anonymous']]) el.setAttribute(k, v);
      setCv(el, true); if (above && el.style) el.style.zIndex = '2';
      el.src = url; stageEl.appendChild(el); return el;
    };
    const createSceneCanvas = (opaque) => {
      const cv = markNoTr(doc.createElement('canvas'));
      cv.className = 'ag-prism-wp-media ag-prism-wp-live-scene'; cv.setAttribute('aria-hidden', 'true');
      return setCv(cv, opaque);
    };
    let coverEl = createCoverEl(previewUrl, false);
    let canvas = createSceneCanvas(false);
    stageEl.appendChild(canvas);
    let ctx = null;
    function removeCoverNow() {
      clrT(coverRemoveTimer); coverRemoveTimer = null;
      if (!coverEl) return;
      const el = coverEl; coverEl = null;
      try { el.removeAttribute?.('src'); el.src = ''; } catch {}
      try { el.remove?.(); } catch {}
    }
    function fadeOutCover() {
      if (!coverEl) return;
      if (coverEl.style) coverEl.style.opacity = '0';
      clrT(coverRemoveTimer);
      coverRemoveTimer = setT(() => { coverRemoveTimer = null; removeCoverNow(); }, COVER_FADE_MS);
    }

    function clearHotSwitchGuard() {
      clrT(hotSwitchGuardTimer);
      hotSwitchGuardTimer = null;
      switchingGuard = false;
    }

    function completeFrameReveal(fw, fh, fSeq, dnaMeta) {
      if (fw > 0) lastFrameW = fw;
      if (fh > 0) lastFrameH = fh;
      invalidateGeometry();
      const needReveal = !firstFrameShown || (hotSwitchPending && !switchingGuard);
      if (!needReveal) return;
      firstFrameShown = true;
      if (hotSwitchPending) { hotSwitchPending = false; clearHotSwitchGuard(); }
      if (canvas.style) canvas.style.opacity = '1';
      fadeOutCover();
      if (onFirstFrame) { try { onFirstFrame(canvas, fSeq, dnaMeta || null); } catch {} }
    }

    function handleSceneStateMsg(msg) {
      if (!msg || typeof msg !== 'object') return;
      const ms = Number(msg.switchSeq) || 0;
      if (ms > 0 && ms < activeSwitchSeq) return;
      if (msg.workshopId !== undefined && msg.workshopId !== null) workshopId = String(msg.workshopId);
      if (ms > 0) activeSwitchSeq = ms;
      const st = String(msg.status || '');
      if (st) sceneStatus = st;
      if (st === 'switching') { switchingGuard = true; if (!ms || ms >= lastStreamingSeq) lastStreamingSeq = 0; }
      else if (st === 'streaming') {
        switchingGuard = false;
        if (ms > lastStreamingSeq) lastStreamingSeq = ms;
        if (paused) sendJson({ type: 'pause' });
        if (throttled || isDomStreaming()) { throttled = true; sendJson({ type: 'throttle', fps: throttleFps }); }
      }
      if (onSceneState) { try { onSceneState(msg); } catch {} }
    }

    function handleDecodedFrame(frame) {
      if (!frame) return;
      const frameSeq = chunkSeqQueue.length > 0 ? chunkSeqQueue.shift() : activeSwitchSeq;
      try {
        if (destroyed || switchingGuard || frameSeq < activeSwitchSeq) return;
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
        completeFrameReveal(fw, fh, frameSeq);
        if (onFrameDrawn) { try { onFrameDrawn(canvas); } catch {} }
      } catch (err) {
        emitError('frame-draw-error', err);
      } finally {
        try { frame.close?.(); } catch {}
      }
    }

    function closeDecoder() {
      chunkSeqQueue.length = 0;
      if (!decoder) return;
      const d = decoder; decoder = null;
      try { if (d.state !== 'closed' && isFn(d.close)) d.close(); } catch {}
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
            chunkSeqQueue.length = 0;
            waitingForKey = true;
            if (decodedCount === 0 && activeCodec === CODEC_PRIMARY) { activeCodec = CODEC_FALLBACK; if (configureDecoder(CODEC_FALLBACK)) return; }
            emitError('decoder-error', err);
          },
        });
        instance.configure({ codec, optimizeForLatency: true });
        decoder = instance; activeCodec = codec;
        return true;
      } catch { try { instance?.close?.(); } catch {} return false; }
    }

    function ensureDecoder() {
      if (destroyed) return false;
      if (decoder && decoder.state !== 'closed') return true;
      if (!VideoDecoderCtor || !EncodedChunkCtor) { emitError('webcodecs-unavailable', 'VideoDecoder or EncodedVideoChunk unavailable'); return false; }
      if (configureDecoder(activeCodec) || (activeCodec !== CODEC_FALLBACK && configureDecoder(CODEC_FALLBACK))) return true;
      emitError('decoder-configure-failed', 'Failed to configure H.264 VideoDecoder');
      return false;
    }

    function handleBinaryBuffer(rawBuf) {
      if (destroyed) return;
      const hdr = parseLiveSceneFrameHeader(rawBuf);
      if (!hdr || !hdr.payload || hdr.payload.byteLength === 0) return;
      if (hdr.width > 0) lastFrameW = hdr.width;
      if (hdr.height > 0) lastFrameH = hdr.height;
      if (waitingForKey) { if (!hdr.isKey) return; waitingForKey = false; }
      if (!hdr.isKey && decoder && Number(decoder.decodeQueueSize) >= 2) { waitingForKey = true; return; }
      if (!ensureDecoder()) return;
      const submitSeq = activeSwitchSeq;
      chunkSeqQueue.push(submitSeq);
      try { decoder.decode(new EncodedChunkCtor({ type: hdr.isKey ? 'key' : 'delta', timestamp: hdr.tsMs * 1000, data: hdr.payload })); }
      catch (err) { chunkSeqQueue.pop(); waitingForKey = true; emitError('decode-error', err); }
    }

    function sendJson(obj) {
      if (destroyed || !ws || ws.readyState !== 1) return false;
      try { ws.send(JSON.stringify(obj)); return true; } catch { return false; }
    }
    function scheduleReconnect() {
      if (destroyed || reconnectTimer !== null) return;
      const delay = BACKOFF_MS[Math.min(reconnectAttempt, BACKOFF_MS.length - 1)];
      reconnectAttempt += 1; waitingForKey = true;
      reconnectTimer = setT(() => { reconnectTimer = null; if (!destroyed) connect(); }, delay);
    }
    function connect() {
      if (destroyed) return;
      if (!WebSocketCtor) { emitError('websocket-unavailable', 'WebSocket unavailable'); return; }
      clrT(reconnectTimer); reconnectTimer = null;
      if (ws) { try { ws.onopen = ws.onmessage = ws.onerror = ws.onclose = null; ws.close(1000, 'reconnect'); } catch {} ws = null; }
      waitingForKey = true;
      let sock = null;
      try { sock = new WebSocketCtor(`ws://127.0.0.1:${port}/stream?token=${encodeURIComponent(token)}`); sock.binaryType = 'arraybuffer'; }
      catch (err) { emitError('ws-connect-failed', err); scheduleReconnect(); return; }
      ws = sock;
      sock.onopen = () => {
        if (destroyed || ws !== sock) return;
        reconnectAttempt = 0; waitingForKey = true; ensureDecoder();
        if (paused) sendJson({ type: 'pause' });
        if (throttled || isDomStreaming()) { throttled = true; sendJson({ type: 'throttle', fps: throttleFps }); }
      };
      sock.onmessage = (ev) => {
        if (destroyed || ws !== sock || !ev || !ev.data) return;
        const d = ev.data;
        if (typeof d === 'string') {
          try {
            const msg = JSON.parse(d);
            if (msg?.type === 'scene_state') handleSceneStateMsg(msg);
            else if (msg?.type === 'scene_switched' && msg.ok === false && (!Number(msg.switchSeq) || Number(msg.switchSeq) >= activeSwitchSeq)) {
              switchingGuard = false; if (hotSwitchPending) { hotSwitchPending = false; clearHotSwitchGuard(); fadeOutCover(); }
              emitError('hot-switch-failed', msg.error || 'hot-switch-failed');
            }
          } catch {}
          return;
        }
        if (typeof d.arrayBuffer === 'function' && !(d instanceof ArrayBuffer) && !ArrayBuffer.isView(d)) {
          void d.arrayBuffer().then((ab) => { if (!destroyed && ws === sock) handleBinaryBuffer(ab); }).catch(() => {});
          return;
        }
        handleBinaryBuffer(d);
      };
      sock.onerror = (err) => { if (!destroyed && ws === sock) emitError('ws-error', err?.message || err || 'WebSocket error'); };
      sock.onclose = () => { if (!destroyed && ws === sock) { ws = null; waitingForKey = true; scheduleReconnect(); } };
    }
    function revokeWorkerUrl() { if (!workerUrl) return; const u = workerUrl; workerUrl = ''; try { UrlApi?.revokeObjectURL?.(u); } catch {} }
    function terminateWorker() {
      if (worker) { const w = worker; worker = null; try { w.onmessage = w.onerror = null; w.postMessage({ type: 'destroy' }); w.terminate?.(); } catch {} }
      workerMode = false; revokeWorkerUrl();
    }
    function startMainThreadMode() { if (!destroyed) { ctx = isFn(canvas.getContext) ? canvas.getContext('2d', { alpha: false }) : null; ensureDecoder(); connect(); } }
    function fallbackFromWorker() {
      if (destroyed) return;
      terminateWorker();
      const oldC = canvas, fresh = createSceneCanvas(firstFrameShown);
      if (oldC?.replaceWith) { try { oldC.replaceWith(fresh); } catch { try { oldC.remove?.(); } catch {} stageEl.appendChild(fresh); } }
      else if (oldC?.parentNode?.replaceChild) { try { oldC.parentNode.replaceChild(fresh, oldC); } catch { try { oldC.remove?.(); } catch {} stageEl.appendChild(fresh); } }
      else { try { oldC?.remove?.(); } catch {} stageEl.appendChild(fresh); }
      canvas = fresh; invalidateGeometry();
      if (onCanvasSwap) { try { onCanvasSwap(fresh, oldC); } catch {} }
      startMainThreadMode();
    }

    function tryStartWorkerMode() {
      if (opts.useWorker === false || (hasMainMocks && !opts.WorkerImpl && !opts.forceWorker)) return false;
      if (!isFn(WorkerCtor) || !isFn(BlobCtor) || !isFn(UrlApi?.createObjectURL) || !OffscreenCtor || !isFn(canvas.transferControlToOffscreen)) return false;
      let url = '', w = null;
      try { url = UrlApi.createObjectURL(new BlobCtor([LIVE_SCENE_WORKER_SRC], { type: 'application/javascript' })); w = new WorkerCtor(url); }
      catch { if (url) { try { UrlApi.revokeObjectURL?.(url); } catch {} } return false; }
      worker = w; workerUrl = url;
      let transferred = false;
      try {
        const offscreen = canvas.transferControlToOffscreen();
        transferred = true; workerMode = true;
        if (isDomStreaming()) throttled = true;
        w.onmessage = (ev) => {
          if (destroyed || worker !== w || !ev?.data) return;
          const m = ev.data;
          if (m.type === 'first_frame') {
            const mSeq = Number(m.switchSeq || 0);
            if (hotSwitchPending && mSeq < activeSwitchSeq) return;
            const dRgba = m.dnaRgba ? (m.dnaRgba instanceof Uint8ClampedArray ? m.dnaRgba : new Uint8ClampedArray(m.dnaRgba)) : null;
            const dMeta = dRgba ? { rgba: dRgba, width: Number(m.dnaWidth) || 64, height: Number(m.dnaHeight) || 36 } : null;
            decodedCount += 1; completeFrameReveal(Number(m.width) || 0, Number(m.height) || 0, mSeq, dMeta);
            if (onFrameDrawn) { try { onFrameDrawn(canvas); } catch {} }
          } else if (m.type === 'mica') {
            if (onMicaPixels && m.rgba) { try { const rgba = m.rgba instanceof Uint8ClampedArray ? m.rgba : new Uint8ClampedArray(m.rgba); onMicaPixels(rgba, Number(m.width) || 30, Number(m.height) || 17); } catch {} }
          } else if (m.type === 'scene_state') { handleSceneStateMsg(m); }
          else if (m.type === 'scene_switched' && m.ok === false && (!Number(m.switchSeq) || Number(m.switchSeq) >= activeSwitchSeq)) {
            switchingGuard = false; if (hotSwitchPending) { hotSwitchPending = false; clearHotSwitchGuard(); fadeOutCover(); }
            emitError('hot-switch-failed', m.error || 'hot-switch-failed');
          } else if (m.type === 'fallback') { fallbackFromWorker(); }
          else if (m.type === 'error') { emitError(m.code || 'worker-error', m.error || 'worker-error'); }
        };
        w.onerror = () => { if (!destroyed && worker === w) fallbackFromWorker(); };
        w.postMessage({
          type: 'init', canvas: offscreen, port, token, width: lastFrameW, height: lastFrameH,
          paused, throttled, baseFps, switchSeq: activeSwitchSeq, micaIntervalMs: MICA_WORKER_INTERVAL_MS,
        }, [offscreen]);
        return true;
      } catch {
        if (transferred) { fallbackFromWorker(); return true; }
        terminateWorker(); return false;
      }
    }

    function clearMouseTrailing() {
      if (mouseTrailingTimer !== null) { clrT(mouseTrailingTimer); mouseTrailingTimer = null; }
      pendingMouse = null;
    }
    function dispatchMouse(cx, cy) {
      lastMouseSentAt = nowMs();
      if (workerMode && worker) { try { worker.postMessage({ type: 'mouse', nx: cx, ny: cy }); return true; } catch { return false; } }
      return sendJson({ type: 'mouse', nx: cx, ny: cy });
    }
    function sendMouse(nx, ny) {
      if (destroyed || paused) return false;
      if (!workerMode && (!ws || ws.readyState !== 1)) return false;
      const cx = Number(clamp01(nx).toFixed(4)), cy = Number(clamp01(ny).toFixed(4));
      const elapsed = lastMouseSentAt > 0 ? nowMs() - lastMouseSentAt : MOUSE_THROTTLE_MS;
      if (elapsed >= MOUSE_THROTTLE_MS) { clearMouseTrailing(); return dispatchMouse(cx, cy); }
      pendingMouse = { nx: cx, ny: cy };
      if (mouseTrailingTimer === null) {
        mouseTrailingTimer = setT(() => {
          mouseTrailingTimer = null;
          const pt = pendingMouse;
          pendingMouse = null;
          if (pt && !destroyed && !paused && (workerMode || (ws && ws.readyState === 1))) dispatchMouse(pt.nx, pt.ny);
        }, Math.max(1, MOUSE_THROTTLE_MS - elapsed));
      }
      return false;
    }

    function readGeomCached() {
      const now = nowMs();
      if (!geomDirty && geomCache && (now - geomCache.at) < GEOM_CACHE_TTL_MS) return geomCache;
      const rect = resolveCanvasRect(isFn(canvas?.getBoundingClientRect) ? canvas.getBoundingClientRect() : null, canvas, win);
      const cs = (isFn(win?.getComputedStyle) ? win.getComputedStyle(canvas) : null) || canvas?.ownerDocument?.defaultView?.getComputedStyle?.(canvas) || canvas?.style || {};
      geomCache = { rect, objectFit: readStyleProp(cs, 'objectFit', 'object-fit') || 'cover', pos: parseObjectPosition(readStyleProp(cs, 'objectPosition', 'object-position') || '50% 50%'), at: now };
      geomDirty = false;
      return geomCache;
    }
    function forwardPointer(clientX, clientY) {
      if (destroyed || paused) return false;
      const cx = Number(clientX), cy = Number(clientY);
      if (!Number.isFinite(cx) || !Number.isFinite(cy)) return false;
      const sw = lastFrameW > 0 ? lastFrameW : (Number(canvas?.width) || Number(liveScene.width) || 0);
      const sh = lastFrameH > 0 ? lastFrameH : (Number(canvas?.height) || Number(liveScene.height) || 0);
      const pt = mapClientPointToSceneNormalized(cx, cy, canvas, sw, sh, readGeomCached());
      return sendMouse(pt.nx, pt.ny);
    }

    const postOrSend = (msg) => {
      if (workerMode && worker) { try { worker.postMessage(msg); return true; } catch { return false; } }
      return sendJson(msg);
    };
    function setPaused(nextPaused) {
      if (destroyed) return false;
      const want = Boolean(nextPaused);
      if (want === paused) return false;
      paused = want;
      if (paused) clearMouseTrailing();
      return postOrSend({ type: paused ? 'pause' : 'resume' });
    }
    function setThrottle(nextThrottled) {
      if (destroyed) return false;
      const want = Boolean(nextThrottled);
      if (want === throttled) return false;
      throttled = want;
      return postOrSend({ type: 'throttle', fps: throttled ? throttleFps : baseFps });
    }
    function syncThrottle() { if (!destroyed) setThrottle(interactionActive || isDomStreaming()); return throttled; }
    function notifyInteraction(ms = INTERACTION_HOLD_MS) {
      if (destroyed) return;
      const holdMs = Number.isFinite(Number(ms)) && Number(ms) > 0 ? Number(ms) : INTERACTION_HOLD_MS;
      interactionActive = true; setThrottle(true); clrT(interactionTimer);
      interactionTimer = setT(() => { interactionTimer = null; interactionActive = false; if (!destroyed) syncThrottle(); }, holdMs);
    }
    const matchesConnection = (ls) => Boolean(ls && Number(ls.port) === port && String(ls.token || '').trim() === token);

    function beginHotSwitch(nextPreviewUrl, nextSwitchSeq, nextWorkshopId) {
      if (destroyed) return false;
      if (nextWorkshopId !== undefined && nextWorkshopId !== null && String(nextWorkshopId).trim()) workshopId = String(nextWorkshopId).trim();
      const seqN = Number(nextSwitchSeq);
      activeSwitchSeq = Number.isFinite(seqN) ? seqN : activeSwitchSeq + 1;
      hotSwitchPending = true;
      switchingGuard = !(Number.isFinite(seqN) && seqN > 0 && lastStreamingSeq >= seqN);
      waitingForKey = true;
      chunkSeqQueue.length = 0;
      if (decoder) {
        let resetOk = false;
        if (decoder.state !== 'closed' && isFn(decoder.reset)) {
          try { decoder.reset(); decoder.configure({ codec: activeCodec, optimizeForLatency: true }); resetOk = true; } catch {}
        }
        if (!resetOk) { closeDecoder(); if (ws) ensureDecoder(); }
      }
      clrT(hotSwitchGuardTimer);
      hotSwitchGuardTimer = setT(() => {
        hotSwitchGuardTimer = null;
        if (destroyed) return;
        switchingGuard = false;
        if (workerMode && worker) { try { worker.postMessage({ type: 'clear_switch_guard' }); } catch {} }
        if (hotSwitchPending) fadeOutCover();
      }, HOT_SWITCH_GUARD_MS);

      const url = typeof nextPreviewUrl === 'string' ? nextPreviewUrl.trim() : '';
      if (url) {
        clrT(coverRemoveTimer); coverRemoveTimer = null;
        if (coverEl) {
          coverEl.src = url;
          if (coverEl.style) { coverEl.style.zIndex = '2'; coverEl.style.opacity = '1'; }
          if (coverEl.parentNode === stageEl) { try { stageEl.appendChild(coverEl); } catch {} }
        } else coverEl = createCoverEl(url, true);
      }
      if (workerMode && worker) { try { worker.postMessage({ type: 'hot_switch', switchSeq: activeSwitchSeq }); } catch {} }
      return true;
    }

    const onInteract = () => { if (!destroyed) notifyInteraction(INTERACTION_HOLD_MS); };
    const toggleInteract = (on) => {
      if (interactBound === on) return;
      interactBound = on;
      const m = on ? 'addEventListener' : 'removeEventListener', o = on ? { capture: true, passive: true } : true;
      for (const ev of ['scroll', 'wheel', 'keydown']) try { doc?.[m]?.(ev, onInteract, o); } catch {}
      try { win?.[m]?.('resize', invalidateGeometry, on ? { passive: true } : undefined); } catch {}
      try { stageEl?.[m]?.('transitionend', invalidateGeometry, on ? { passive: true } : undefined); } catch {}
    };
    function destroy() {
      if (destroyed) return;
      destroyed = true;
      clearMouseTrailing(); toggleInteract(false); clrT(interactionTimer); interactionTimer = null; interactionActive = false;
      clearHotSwitchGuard(); clrT(reconnectTimer); reconnectTimer = null; removeCoverNow(); terminateWorker();
      if (ws) { const s = ws; ws = null; try { s.onopen = s.onmessage = s.onerror = s.onclose = null; s.close(1000, 'destroy'); } catch {} }
      closeDecoder(); geomCache = null; geomDirty = true;
      try { canvas.width = canvas.height = 0; canvas.remove?.(); } catch {}
    }

    toggleInteract(true);
    if (!tryStartWorkerMode()) startMainThreadMode();

    return {
      get canvas() { return canvas; },
      getCoverEl: () => coverEl, isPaused: () => paused, isThrottled: () => throttled,
      isWorkerMode: () => workerMode, isDestroyed: () => destroyed, hasFirstFrame: () => firstFrameShown,
      matchesConnection, beginHotSwitch, sendMouse, forwardPointer, invalidateGeometry,
      setPaused, setThrottle, notifyInteraction, syncThrottle, destroy,
      getDebugState: () => ({
        destroyed, paused, throttled, workerMode, waitingForKey, firstFrameShown,
        hotSwitchPending, sceneStatus, decodedCount, reconnectAttempt,
        codec: activeCodec, port, workshopId, switchSeq: activeSwitchSeq,
      }),
    };
  }

  const exported = {
    HEADER_BYTES, FRAME_TYPE_VIDEO, BACKOFF_MS, MOUSE_THROTTLE_MS,
    HOT_SWITCH_GUARD_MS, INTERACTION_HOLD_MS, MICA_WORKER_INTERVAL_MS, LIVE_SCENE_WORKER_SRC,
    parseLiveSceneFrameHeader, parseObjectPosition, mapClientPointToSceneNormalized, createLiveSceneController,
  };

  G.__agPrismWpLiveSceneStage = exported;
  if (typeof window !== 'undefined' && window !== G) window.__agPrismWpLiveSceneStage = exported;
  if (typeof module === 'object' && module.exports) module.exports = exported;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
