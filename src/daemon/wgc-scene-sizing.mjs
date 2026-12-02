export const DEFAULT_PROP_RETRY_DELAYS_MS = Object.freeze([0, 650]);
export const isPlainObject = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
export const trimStr = (v, fb = '') => (typeof v === 'string' && v.trim() ? v.trim() : fb);
export const clampInt = (value, min, max, fallback) => (Number.isFinite(Number(value))
  ? Math.max(min, Math.min(max, Math.round(Number(value))))
  : fallback);
export const safeExists = (fn, p) => { try { return Boolean(p && fn(p)); } catch { return false; } };

export const isPidAlive = (pid) => {
  const n = Number(pid);
  if (!Number.isInteger(n) || n <= 0) return false;
  try { process.kill(n, 0); return true; } catch (err) { return err?.code === 'EPERM'; }
};

export function normalizeRetryDelays(rawDelays) {
  if (!Array.isArray(rawDelays)) return [...DEFAULT_PROP_RETRY_DELAYS_MS];
  const out = [];
  for (const item of rawDelays) {
    const n = Number(item);
    if (Number.isFinite(n) && n >= 0) out.push(Math.min(30000, Math.round(n)));
  }
  return out;
}

export function resolveEffectiveProps(params) {
  if (isPlainObject(params?.wePayload)) return Object.keys(params.wePayload).length > 0 ? params.wePayload : null;
  if (isPlainObject(params?.savedProps)) return Object.keys(params.savedProps).length > 0 ? params.savedProps : null;
  return null;
}

export function buildWindowMutedProps(effectiveProps) {
  return { ...(isPlainObject(effectiveProps) ? effectiveProps : {}), volume: 0 };
}

export function computeAspectMatchedSceneSize(viewportWidth, viewportHeight, maxW = 1920, maxH = 1080) {
  const canvasWidth = Math.max(640, Math.floor(Number(maxW) || 1920) & ~1);
  const canvasHeight = Math.max(360, Math.floor(Number(maxH) || 1080) & ~1);
  const viewWidth = Number(viewportWidth);
  const viewHeight = Number(viewportHeight);
  if (!Number.isFinite(viewWidth) || !Number.isFinite(viewHeight) || viewWidth <= 0 || viewHeight <= 0) {
    return { width: canvasWidth, height: canvasHeight };
  }
  const scale = Math.min(canvasWidth / viewWidth, canvasHeight / viewHeight);
  return {
    width: Math.max(640, Math.min(canvasWidth, Math.floor(viewWidth * scale) & ~1)),
    height: Math.max(360, Math.min(canvasHeight, Math.floor(viewHeight * scale) & ~1)),
  };
}

export function resolveSceneBridgeSize(params = {}, activeBridge = null) {
  if (Number.isFinite(Number(params.width)) && Number.isFinite(Number(params.height))) {
    return {
      width: clampInt(params.width, 160, 7680, 1920),
      height: clampInt(params.height, 90, 4320, 1080),
    };
  }
  const size = computeAspectMatchedSceneSize(params?.viewportWidth, params?.viewportHeight);
  if (activeBridge && !activeBridge.exited && activeBridge.width > 0 && activeBridge.height > 0) {
    if (Math.abs((size.width / size.height) - (activeBridge.width / activeBridge.height)) < 0.12) {
      return { width: activeBridge.width, height: activeBridge.height };
    }
  }
  return size;
}
