// Pure-Node local proxy auto-detection and TCP connectivity probe (zero external deps, zero shell spawns).

import net from 'node:net';

export const COMMON_PROXY_PORTS = Object.freeze([7897, 7890, 10808, 10809, 1080, 20171]);
const ENV_PROXY_KEYS = Object.freeze([
  'HTTPS_PROXY', 'https_proxy', 'HTTP_PROXY', 'http_proxy', 'ALL_PROXY', 'all_proxy',
]);
const ALLOWED_PROTOCOLS = new Set(['http:', 'https:', 'socks5:', 'socks5h:']);

export function parseSafeProxyTarget(raw) {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 512 || /[\x00-\x1f\x7f\s]/.test(trimmed)) return null;
  let parsed;
  try {
    parsed = new URL(trimmed.includes('://') ? trimmed : `http://${trimmed}`);
  } catch {
    return null;
  }
  if (!ALLOWED_PROTOCOLS.has(parsed.protocol)) return null;
  const host = parsed.hostname.replace(/^\[|\]$/g, '').toLowerCase();
  if (!host || host === '0.0.0.0' || host === '::') return null;
  const defaultPort = parsed.protocol === 'https:' ? 443 : (parsed.protocol.startsWith('socks') ? 1080 : 80);
  const port = parsed.port ? Number(parsed.port) : defaultPort;
  if (!Number.isInteger(port) || port < 1 || port > 65535) return null;
  const cleanHost = host.includes(':') ? `[${host}]` : host;
  return {
    protocol: parsed.protocol,
    host,
    port,
    url: `${parsed.protocol}//${cleanHost}:${port}`,
  };
}

export function probeTcpPort(host, port, timeoutMs = 400) {
  return new Promise((resolve) => {
    const start = Date.now();
    let settled = false;
    const sock = new net.Socket();
    const finish = (res) => {
      if (settled) return;
      settled = true;
      try { sock.destroy(); } catch {}
      resolve(res);
    };
    sock.setTimeout(Math.max(100, Math.min(5000, Number(timeoutMs) || 400)));
    sock.once('connect', () => finish({ reachable: true, latencyMs: Math.max(1, Date.now() - start) }));
    sock.once('timeout', () => finish({ reachable: false, error: 'timeout' }));
    sock.once('error', (err) => finish({ reachable: false, error: err?.code || 'connect_failed' }));
    try {
      sock.connect(port, host);
    } catch (err) {
      finish({ reachable: false, error: err?.code || 'connect_failed' });
    }
  });
}

export async function detectLocalProxies({ env = process.env, ports = COMMON_PROXY_PORTS, timeoutMs = 350 } = {}) {
  const seen = new Set();
  const checks = [];
  const pushTarget = (target, source) => {
    if (!target) return;
    const canonHost = target.host === 'localhost' ? '127.0.0.1' : target.host;
    const key = `${canonHost}:${target.port}`;
    if (seen.has(key)) return;
    seen.add(key);
    checks.push({ ...target, source });
  };

  for (const k of ENV_PROXY_KEYS) {
    const v = env?.[k];
    if (typeof v === 'string' && v.trim()) pushTarget(parseSafeProxyTarget(v), 'env');
  }
  for (const port of ports) {
    pushTarget({ protocol: 'http:', host: '127.0.0.1', port, url: `http://127.0.0.1:${port}` }, 'port');
  }

  const results = await Promise.all(
    checks.map(async (item) => {
      const probe = await probeTcpPort(item.host, item.port, timeoutMs);
      return probe.reachable ? { url: item.url, host: item.host, port: item.port, source: item.source, latencyMs: probe.latencyMs } : null;
    })
  );
  const candidates = results.filter(Boolean);
  return { ok: true, candidates, best: candidates[0] || null };
}

export async function probeProxyConnectivity(proxyUrl, { timeoutMs = 2500 } = {}) {
  const target = parseSafeProxyTarget(proxyUrl);
  if (!target) {
    return { ok: false, reachable: false, code: 'invalid_proxy_url', error: 'Invalid proxy URL' };
  }
  const probe = await probeTcpPort(target.host, target.port, timeoutMs);
  return {
    ok: probe.reachable,
    reachable: probe.reachable,
    url: target.url,
    host: target.host,
    port: target.port,
    latencyMs: probe.reachable ? probe.latencyMs : null,
    ...(probe.reachable ? {} : { code: 'proxy_unreachable', error: probe.error || 'connect_failed' }),
  };
}
