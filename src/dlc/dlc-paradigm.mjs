import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { revertDlcConfig, revertWallpaperConfig } from './dlc-config.mjs';
import { PERIODIC_3D_ONLY_FILES } from '../channels/builders-studio.cjs';
import { humanError } from './dlc-errors.mjs';

export const MAX_DLC_UNCOMPRESSED_BYTES = 64 * 1024 * 1024;
export const MAX_DLC_FILE_COUNT = 256;
export const LOCAL_BRIDGE_RECEIPT = 'Local WebEngine bridge mode.\n';
export const OFFICIAL_PACK_KINDS = Object.freeze({
  'wallpaper-scene-engine': Object.freeze({ kind: 'engine-dlc', parentModule: 'wallpaper' }),
  'periodic-keyboard-3d': Object.freeze({ kind: 'ui-addon', parentModule: 'periodicModelPicker' }),
});

const freezeList = (items) => Object.freeze([...items]);
const isPlainObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)
  && (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
const fail = (code, extra = {}) => ({ ok: false, code, error: code, humanError: humanError(code, extra.id || 'package', extra.locale), ...extra });
const callLifecycle = (name) => async ({ opts = {}, ...context } = {}) => {
  if (typeof opts[name] === 'function') return opts[name](context);
  return { ok: true };
};

function stripJsComments(source) {
  let output = '', quote = '', escaped = false;
  for (let i = 0; i < source.length; i += 1) {
    const char = source[i], next = source[i + 1];
    if (quote) {
      output += char;
      if (escaped) escaped = false;
      else if (char === '\\') escaped = true;
      else if (char === quote) quote = '';
    } else if (char === '"' || char === "'" || char === '`') {
      quote = char;
      output += char;
    } else if (char === '/' && next === '/') {
      output += ' ';
      while (i + 1 < source.length && source[i + 1] !== '\n' && source[i + 1] !== '\r') i += 1;
    } else if (char === '/' && next === '*') {
      output += ' ';
      i += 2;
      while (i < source.length && !(source[i] === '*' && source[i + 1] === '/')) i += 1;
      i += 1;
    } else output += char;
  }
  return output;
}

function isAllowedExternalUrl(raw) {
  try {
    const parsed = new URL(raw);
    if (parsed.username || parsed.password) return false;
    if (raw === 'http://www.w3.org/2000/svg' || raw === 'http://www.w3.org/1999/xlink') return true;
    if (parsed.origin === 'https://rmvdesi.github.io') {
      return parsed.pathname.startsWith('/obsidian-prism/') && !/%(?:2f|5c)/i.test(parsed.pathname);
    }
    return parsed.protocol === 'http:' && ['127.0.0.1', 'localhost'].includes(parsed.hostname);
  } catch {
    return false;
  }
}

function scanJs(buffer) {
  const source = stripJsComments(Buffer.from(buffer).toString('utf8'));
  if (/\.(?:innerHTML|outerHTML|insertAdjacentHTML)\b|\bdocument\s*\.\s*write(?:ln)?\s*\(|\bsrcdoc\b/i.test(source)) return 'html_injection_api';
  if (/\b(?:eval|Function|import)\s*\(/.test(source)) return 'dynamic_code_execution';
  if (/data\s*:\s*text\/html/i.test(source)) return 'html_data_url';
  for (const match of source.matchAll(/https?:\/\/[^\s"'`<>)}\]]+/gi)) {
    if (!isAllowedExternalUrl(match[0].replace(/[.,;]+$/, ''))) return 'untrusted_external_url';
  }
  return null;
}

function scanThemeCssUrls(source, relPath) {
  // Ignore CSS comments and ordinary strings. Reject escapes in syntax so a
  // resource token cannot be spelled differently from what the scanner sees.
  const tokens = /\/\*[\s\S]*?(?:\*\/|$)|"(?:(?:\\[\s\S])|[^"\\])*"|'(?:(?:\\[\s\S])|[^'\\])*'|\\|@import(?![\w-])|(?<![\w-])url\s*\(/gi;
  const urlValue = /^url\s*\(\s*(?:"([^"]*)"|'([^']*)'|([^()\s"'\\]+))\s*\)/i;
  const importValue = /^\s*(?:"([^"]*)"|'([^']*)')/;
  const skipSpaceAndComments = /^(?:\s+|\/\*[\s\S]*?\*\/)*/;
  for (let token; (token = tokens.exec(source));) {
    const spelling = token[0].toLowerCase();
    if (spelling === '\\') return 'active_css_content';
    const isImport = spelling === '@import';
    if (!isImport && !spelling.endsWith('(')) continue;
    const value = isImport
      ? source.slice(tokens.lastIndex).replace(skipSpaceAndComments, '')
      : source.slice(token.index);
    const match = urlValue.exec(value) || (isImport && importValue.exec(value));
    const target = match?.[1] ?? match?.[2] ?? match?.[3] ?? '';
    const resolved = path.posix.join(path.posix.dirname(relPath), target);
    if (!/^[\w.~][\w.~ /-]*$/.test(target) || resolved === '..' || resolved.startsWith('../')) {
      return isImport ? 'external_css_import' : 'external_css_url';
    }
  }
  return null;
}

function scanCss(buffer, themePath = null) {
  const source = Buffer.from(buffer).toString('utf8');
  if (/[^\u0000-\x7f]/.test(source)) return 'non_ascii_css';
  if (/:has\s*\(/i.test(source)) return 'css_has_selector';
  if (/@import\s+(?:url\s*\(\s*)?['"]?https?:/i.test(source)) return 'external_css_import';
  if (themePath && /javascript\s*:|expression\s*\(/i.test(source)) return 'active_css_content';
  return themePath ? scanThemeCssUrls(source, themePath) : null;
}

const uiAddon = Object.freeze({
  kind: 'ui-addon',
  parentModule: 'periodicModelPicker',
  allowedExtensions: freezeList(['.js', '.css', '.json', '.png', '.webp', '.woff2', '.glsl', '.md', '.txt']),
  officialTrustedReleases: Object.freeze({
    'periodic-keyboard-3d': Object.freeze({
      files: Object.freeze({
        'pbr-grain-assets.js': freezeList(['42bb4854a3be43537f2c29a5218b5670bfd3a420028e3c6067fab994a3132a53']),
        'audio-fx.js': freezeList(['4a63607e6b214a3db938a930053e7054361412fcf14e62b22e169db826c42d09']),
        'oled-cyber-screen.js': freezeList(['023ff73b8273d15f843503a3bb26076cbad37b506cba5e04a981884dbefb70c8']),
        'keyboard-3d-gl.js': freezeList(['5e4c7d024256a85cf150746cc54ab72e9dbb3452fc44070b568a42ab1c4543f9']),
        'bento-ui.js': freezeList(['5b58c458e87721605a19d91c0f0254496812e0ca0a1fc72264aa21a7dc3a0f0a']),
        'periodic-picker.js': freezeList(['67d99891dee30d44e36ed0f4b3612e1f648ddc0a39c9ce1bae22f1d756934e83']),
      }),
    }),
  }),
  staticSecurityScan(relPath, buffer) {
    const ext = path.posix.extname(relPath);
    const reason = ext === '.js' ? scanJs(buffer) : ext === '.css' ? scanCss(buffer) : null;
    return reason ? fail('dlc_static_security_failed', { reason }) : { ok: true };
  },
  activate: callLifecycle('activate'),
  deactivate: callLifecycle('deactivate'),
  uninstallFallback: ({ id, opts = {} } = {}) => revertDlcConfig(id, 'ui-addon', opts),
});

const engineDlc = Object.freeze({
  kind: 'engine-dlc',
  parentModule: 'wallpaper',
  allowedExtensions: freezeList(['.exe', '.dll', '.node', '.json', '.txt', '.md']),
  officialPackIds: freezeList(Object.keys(OFFICIAL_PACK_KINDS).filter((id) => OFFICIAL_PACK_KINDS[id].kind === 'engine-dlc')),
  officialTrustedBinaries: Object.freeze({
    'wallpaper-scene-engine': Object.freeze({
      files: Object.freeze({
        'bin/obsidian-prism-wgc-bridge.exe': freezeList(['11a2cb29bef0986125dd916ec77bc45dd9ce8bd06b241499e0c3f99e997d4b83']),
      }),
    }),
  }),
  staticSecurityScan: () => ({ ok: true }),
  activate: callLifecycle('activate'),
  deactivate: callLifecycle('deactivate'),
  uninstallFallback: ({ id, opts = {} } = {}) => revertWallpaperConfig(id, opts),
});

const theme = Object.freeze({
  kind: 'theme',
  parentModule: 'appearance',
  allowedExtensions: freezeList(['.css', '.json', '.png', '.webp', '.woff2', '.glsl', '.md', '.txt']),
  staticSecurityScan(relPath, buffer) {
    const reason = path.posix.extname(relPath) === '.css' ? scanCss(buffer, relPath) : null;
    return reason ? fail('dlc_static_security_failed', { reason }) : { ok: true };
  },
  activate: callLifecycle('activate'),
  deactivate: callLifecycle('deactivate'),
  uninstallFallback: ({ id, opts = {} } = {}) => revertDlcConfig(id, 'theme', opts),
});

export const DLC_PARADIGM_REGISTRY = Object.freeze({ 'ui-addon': uiAddon, 'engine-dlc': engineDlc, theme });
export const DLC_MANIFEST_FILES = freezeList(['dlc.manifest.json', 'manifest.json']);
export const DLC_NATIVE_EXTENSIONS = freezeList(['.exe', '.dll', '.node']);
export function isDlcExtensionAllowed(kind, relPath) {
  if (!Object.hasOwn(DLC_PARADIGM_REGISTRY, kind)) return false;
  const paradigm = DLC_PARADIGM_REGISTRY[kind];
  const ext = path.posix.extname(relPath);
  return Boolean(ext && paradigm.allowedExtensions.includes(ext));
}

export function validateDlcPackageFiles(manifest, files, opts = {}) {
  const officialKind = OFFICIAL_PACK_KINDS[manifest?.id]?.kind;
  if (!Object.hasOwn(DLC_PARADIGM_REGISTRY, manifest?.kind) || (officialKind && manifest.kind !== officialKind)) {
    return fail('dlc_unknown_kind', { id: manifest?.id, locale: opts.locale });
  }
  const paradigm = DLC_PARADIGM_REGISTRY[manifest?.kind];
  const declared = manifest.integrity.files;
  const fileMap = files instanceof Map ? files : new Map(Object.entries(files || {}));
  const actual = new Set(fileMap.keys());
  const expected = new Set(Object.keys(declared));
  const excluded = (rel) => DLC_MANIFEST_FILES.includes(rel) || rel === '.dlc-meta.json';

  for (const rel of actual) {
    if (excluded(rel)) continue;
    if (!isDlcExtensionAllowed(manifest.kind, rel)) return fail('dlc_disallowed_extension', { id: manifest.id, locale: opts.locale, file: rel });
  }
  for (const [rel, value] of fileMap) {
    if (excluded(rel)) continue;
    if (!expected.has(rel)) return fail('dlc_undeclared_file', { id: manifest.id, locale: opts.locale, file: rel });
    const content = Buffer.isBuffer(value) ? value : Buffer.from(value);
    if (manifest.kind !== 'engine-dlc') {
      const scan = paradigm.staticSecurityScan(rel, content);
      if (!scan.ok) return fail('dlc_static_security_failed', { id: manifest.id, locale: opts.locale, file: rel, reason: scan.reason });
    }
    const digest = opts.sha256Hex(content);
    if (digest !== declared[rel]) return fail('dlc_integrity_failed', { id: manifest.id, locale: opts.locale, file: rel, mismatchedFiles: [rel] });
  }
  for (const rel of expected) {
    if (!actual.has(rel)) return fail('dlc_integrity_failed', { id: manifest.id, locale: opts.locale, missingFiles: [rel] });
  }
  if (manifest.kind === 'engine-dlc') {
    const trust = verifyTrustedEngineFiles(manifest.id, fileMap, opts);
    if (!trust.ok) return trust;
  }
  if (manifest.kind === 'ui-addon') {
    const trust = verifyTrustedUiAddonFiles(manifest.id, fileMap, opts);
    if (!trust.ok) return trust;
  }
  return { ok: true };
}

export function verifyTrustedUiAddonFiles(packId, files, opts = {}) {
  if (packId !== 'periodic-keyboard-3d') return { ok: true };
  if (opts.remoteCatalogVerified === true) return { ok: true };
  const fileMap = files instanceof Map ? files : new Map(Object.entries(files || {}));
  const injected = isPlainObject(opts.trustedUiReleases) ? opts.trustedUiReleases : {};
  const baseRelease = Object.hasOwn(uiAddon.officialTrustedReleases, packId) ? uiAddon.officialTrustedReleases[packId] : null;
  const addedRelease = Object.hasOwn(injected, packId) ? injected[packId] : null;
  const release = isPlainObject(addedRelease) ? addedRelease : baseRelease;
  const trustedFiles = isPlainObject(release?.files) ? release.files : null;
  if (!trustedFiles) return fail('dlc_untrusted_ui_addon', { id: packId, locale: opts.locale, reason: 'missing_trusted_files' });
  const required = Object.keys(trustedFiles);
  const excluded = (rel) => DLC_MANIFEST_FILES.includes(rel) || rel === '.dlc-meta.json';
  const actual = [...fileMap.keys()].filter((rel) => !excluded(rel));
  if (!required.length) return fail('dlc_untrusted_ui_addon', { id: packId, locale: opts.locale, reason: 'missing_trusted_files' });
  const hashFn = typeof opts.sha256Hex === 'function' ? opts.sha256Hex : (buf) => crypto.createHash('sha256').update(buf).digest('hex').toLowerCase();
  for (const rel of new Set([...required, ...actual])) {
    if (!Object.hasOwn(trustedFiles, rel)) {
      return fail('dlc_untrusted_ui_addon', { id: packId, file: rel, locale: opts.locale, reason: 'untrusted_file_name' });
    }
    if (!fileMap.has(rel)) {
      return fail('dlc_untrusted_ui_addon', { id: packId, file: rel, locale: opts.locale, reason: 'missing_trusted_file' });
    }
    const value = fileMap.get(rel);
    const digest = hashFn(Buffer.isBuffer(value) ? value : Buffer.from(value));
    const accepted = trustedFiles[rel];
    const matched = Array.isArray(accepted) ? accepted.includes(digest) : (typeof accepted === 'string' && accepted === digest);
    if (!matched) {
      return fail('dlc_untrusted_ui_addon', { id: packId, file: rel, locale: opts.locale, reason: 'untrusted_ui_addon_hash' });
    }
  }
  return { ok: true };
}

export function verifyTrustedEngineFiles(packId, files, opts = {}) {
  const injected = isPlainObject(opts.trustedEngineReleases) ? opts.trustedEngineReleases : {};
  const baseRelease = Object.hasOwn(engineDlc.officialTrustedBinaries, packId) ? engineDlc.officialTrustedBinaries[packId] : null;
  const addedRelease = Object.hasOwn(injected, packId) ? injected[packId] : null;
  if (!isPlainObject(addedRelease ?? baseRelease)) return fail('dlc_untrusted_engine_binary', { id: packId, locale: opts.locale, reason: 'untrusted_pack_id' });
  const trustedFiles = isPlainObject(addedRelease?.files) ? addedRelease.files : baseRelease?.files;
  const zipHashes = Array.isArray(addedRelease?.zipSha256) ? addedRelease.zipSha256 : (baseRelease?.zipSha256 || []);
  if (opts.checkZipHash !== false && zipHashes.length && !zipHashes.includes(String(opts.zipSha256 || '').toLowerCase())) {
    return fail('dlc_untrusted_engine_binary', { id: packId, locale: opts.locale, reason: 'untrusted_zip_hash' });
  }
  // The built-in local install can create a receipt without a bundled binary.
  // A ZIP cannot opt into local mode or supply installed metadata.
  const localReceipt = opts.localBridgeMode === true && packId === 'wallpaper-scene-engine'
    && files.get('local-bridge.txt')?.toString('utf8') === LOCAL_BRIDGE_RECEIPT
    && [...files.keys()].every((rel) => DLC_MANIFEST_FILES.includes(rel) || rel === '.dlc-meta.json' || rel === 'local-bridge.txt');
  if (localReceipt) return { ok: true };
  const required = Object.keys(trustedFiles || {});
  if (!required.length) return fail('dlc_untrusted_engine_binary', { id: packId, locale: opts.locale, reason: 'missing_trusted_files' });
  const native = [...files.keys()].filter((rel) => DLC_NATIVE_EXTENSIONS.includes(path.posix.extname(rel)));
  for (const rel of new Set([...required, ...native])) {
    const value = files.get(rel), accepted = trustedFiles[rel];
    if (!files.has(rel)) {
      return fail('dlc_untrusted_engine_binary', { id: packId, locale: opts.locale, file: rel, reason: 'missing_trusted_file' });
    }
    const digest = typeof opts.sha256Hex === 'function' ? opts.sha256Hex(Buffer.isBuffer(value) ? value : Buffer.from(value)) : '';
    if (!Array.isArray(accepted) || !accepted.includes(digest)) {
      return fail('dlc_untrusted_engine_binary', { id: packId, locale: opts.locale, file: rel, reason: 'untrusted_binary_hash' });
    }
  }
  return { ok: true };
}

export function prepareDlcZipInstall(zipBuf, opts, deps) {
  const actualSha = Buffer.isBuffer(zipBuf) ? deps.sha256Hex(zipBuf) : '';
  const parsed = deps.parseSafeZipBuffer(zipBuf, {
    maxBytes: Math.min(MAX_DLC_UNCOMPRESSED_BYTES, Math.max(1, Number(opts.maxBytes) || MAX_DLC_UNCOMPRESSED_BYTES)),
    maxFiles: Math.min(MAX_DLC_FILE_COUNT, Math.max(1, Number(opts.maxFiles) || MAX_DLC_FILE_COUNT)),
  });
  if (!parsed.ok) return parsed.error?.startsWith('dlc_') ? fail(parsed.error, { id: 'package', locale: opts.locale, file: parsed.file }) : parsed;
  const manifestEntry = parsed.entries.find((entry) => entry.path === 'dlc.manifest.json')
    || parsed.entries.find((entry) => entry.path === 'manifest.json');
  if (!manifestEntry) return { ok: false, error: 'missing_pack_manifest' };
  let rawManifest;
  try { rawManifest = JSON.parse(manifestEntry.data.toString('utf8').replace(/^\uFEFF/, '')); } catch {
    return { ok: false, error: 'invalid_manifest_json' };
  }
  const check = deps.validateDlcPackManifest(rawManifest, {
    expectedPackId: opts.expectedPackId || null, expectedKind: opts.expectedKind, currentPrismVersion: opts.currentPrismVersion || null,
    platform: opts.platform, arch: opts.arch, locale: opts.locale,
  });
  if (!check.ok) return check;
  for (const entry of parsed.entries) {
    const pathCheck = deps.validateZipEntryPath(entry.path, { kind: check.manifest.kind });
    if (!pathCheck.ok) return fail(pathCheck.error, { id: check.manifest.id, locale: opts.locale, file: entry.path, ext: pathCheck.ext });
  }
  const fileMap = new Map(parsed.entries.map((entry) => [entry.path, entry.data]));
  if (check.manifest.id === 'periodic-keyboard-3d') {
    const declared = check.manifest.integrity.files;
    if (manifestEntry.path !== 'dlc.manifest.json' || rawManifest.parentModule !== uiAddon.parentModule
      || Object.keys(declared).length !== PERIODIC_3D_ONLY_FILES.length
      || PERIODIC_3D_ONLY_FILES.some((name) => !fileMap.get(name)?.length || !Object.hasOwn(declared, name))) {
      return fail('dlc_integrity_failed', { id: check.manifest.id, locale: opts.locale });
    }
  }
  const fileCheck = validateDlcPackageFiles(check.manifest, fileMap, {
    sha256Hex: deps.sha256Hex, trustedEngineReleases: opts.trustedEngineReleases,
    trustedUiReleases: opts.trustedUiReleases, remoteCatalogVerified: opts.remoteCatalogVerified === true,
    zipSha256: actualSha, locale: opts.locale,
  });
  return fileCheck.ok ? { ok: true, manifest: check.manifest, parsed, actualSha } : fileCheck;
}

export function assertSafeEngineRuntimeCacheDir(cacheDir, symlinkError = 'zip_symlink_not_allowed') {
  for (const entry of fs.readdirSync(cacheDir, { withFileTypes: true })) {
    const abs = path.join(cacheDir, entry.name);
    const stat = fs.lstatSync(abs);
    if (stat.isSymbolicLink()) throw new Error(symlinkError);
    if (!stat.isFile()) throw new Error('invalid_entry');
    if (path.extname(entry.name).toLowerCase() !== '.mp4') throw new Error('dlc_disallowed_extension');
  }
}

export function installLocalEnginePackage(packId, opts, deps) {
  const defaultPack = deps.defaultPack;
  const id = String(packId || defaultPack.id).trim() || defaultPack.id;
  const platform = opts.platform ?? process.platform;
  if (!deps.DLC_PACK_ID_RE.test(id)) return { ok: false, error: 'invalid_pack_id' };
  if (id !== defaultPack.id) return { ok: false, error: 'unsupported_local_engine_dlc' };
  if (platform !== 'win32') return { ok: false, error: 'unsupported_platform', platform, requiredPlatform: 'win32' };
  const dlcDir = deps.getDlcRootDir(opts), key = deps.statusKey(id, opts), targetDir = path.join(dlcDir, id), payloads = new Map();
  try {
    if (fs.existsSync(targetDir)) {
      const visit = (dir) => {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
          const abs = path.join(dir, entry.name), stat = fs.lstatSync(abs);
          if (stat.isSymbolicLink()) throw new Error('refused_symlink_migration');
          if (stat.isDirectory()) {
            if (dir === targetDir && id === 'wallpaper-scene-engine' && entry.name === 'rendered-cache') {
              assertSafeEngineRuntimeCacheDir(abs, 'refused_symlink_migration');
              continue;
            }
            visit(abs);
          } else if (stat.isFile()) {
            const rel = path.relative(targetDir, abs).split(path.sep).join('/');
            if (!['dlc.manifest.json', 'manifest.json', '.dlc-meta.json'].includes(rel)) payloads.set(rel, fs.readFileSync(abs));
          } else throw new Error('invalid_migration_entry');
        }
      };
      visit(targetDir);
    }
    if (payloads.size === 0) payloads.set('local-bridge.txt', Buffer.from(deps.localBridgeReceipt));
    const integrityFiles = Object.fromEntries([...payloads].map(([rel, data]) => [rel, deps.sha256Hex(data)]));
    const check = deps.validateDlcPackManifest({ ...defaultPack, integrity: { algorithm: 'sha256', files: integrityFiles } }, {
      expectedPackId: id, currentPrismVersion: opts.currentPrismVersion || null, platform, arch: opts.arch, locale: opts.locale,
    });
    if (!check.ok) return check;
    const fileCheck = validateDlcPackageFiles(check.manifest, payloads, {
      sha256Hex: deps.sha256Hex, trustedEngineReleases: opts.trustedEngineReleases,
      checkZipHash: false, localBridgeMode: true, locale: opts.locale,
    });
    if (!fileCheck.ok) return fileCheck;
    const manifestData = Buffer.from(`${JSON.stringify(check.manifest, null, 2)}\n`, 'utf8');
    const entries = [...payloads].map(([rel, data]) => ({ path: rel, segments: rel.split('/'), data }));
    for (const name of DLC_MANIFEST_FILES) entries.push({ path: name, segments: [name], data: manifestData });
    deps.bumpEpoch(key);
    deps.abortInflight(key);
    const installed = deps.atomicExtractZipEntries(entries, check.manifest, dlcDir, {
      source: 'local-we-bridge', mode: 'local-we-bridge', totalBytes: entries.reduce((total, entry) => total + entry.data.length, 0),
    });
    if (!installed.ok) {
      deps.setInstallState(key, id, 'error', 0, manifestData.length, 0, installed.error);
      return installed;
    }
    deps.setInstallState(key, id, 'done', manifestData.length, manifestData.length, 100);
    return { ...installed, mode: 'local-we-bridge', manifest: check.manifest };
  } catch (error) {
    const code = String(error?.message || 'local_engine_dlc_install_failed');
    deps.setInstallState(key, id, 'error', 0, 0, 0, code);
    return { ok: false, error: code };
  }
}

export function isPlainDlcObject(value) {
  return isPlainObject(value);
}

export function commitValidatedDlcEntries(entries, manifest, dlcDir, meta, deps) {
  const writeExclusive = (filePath, data) => {
    const fd = fs.openSync(filePath, 'wx', 0o600);
    try { fs.writeFileSync(fd, data); try { fs.fsyncSync(fd); } catch {} } finally { fs.closeSync(fd); }
  };
  const removeTree = (target) => { if (target) try { fs.rmSync(target, { recursive: true, force: true }); } catch {} };
  let realDlc, targetDir, targetExists;
  try { ({ realDlc, targetDir, exists: targetExists } = deps.resolveSafePackTarget(dlcDir, manifest.id, { createDlcDir: true })); } catch (error) {
    return { ok: false, error: String(error?.message || 'target_stat_failed') };
  }
  const nonce = crypto.randomBytes(6).toString('hex');
  let stagingDir = path.join(dlcDir, `.staging-${manifest.id}-${process.pid}-${nonce}`), backupDir = null;
  try {
    fs.mkdirSync(stagingDir, { mode: 0o700 });
    const realStaging = fs.realpathSync(stagingDir);
    if (!deps.isWithinDir(realStaging, realDlc, false)) throw new Error('refused_symlink_staging');
    for (const entry of entries) {
      const destFile = path.resolve(stagingDir, ...entry.segments);
      if (!deps.isWithinDir(destFile, stagingDir, false)) throw new Error('zip_slip_detected');
      const parentDir = path.dirname(destFile);
      fs.mkdirSync(parentDir, { recursive: true, mode: 0o700 });
      deps.assertNoSymlink(parentDir, { expectDir: true });
      if (!deps.isWithinDir(fs.realpathSync(parentDir), realStaging, true)) throw new Error('zip_slip_detected');
      writeExclusive(destFile, entry.data);
    }
    const periodicManifest = manifest.id === 'periodic-keyboard-3d' && entries.find((entry) => entry.path === 'dlc.manifest.json');
    const manifestSha256 = periodicManifest && crypto.createHash('sha256').update(periodicManifest.data).digest('hex');
    const metaJson = `${JSON.stringify({ ...(manifestSha256 ? { manifestSha256 } : {}), id: manifest.id, version: manifest.version, source: meta.source || 'offline', ...(meta.mode ? { mode: meta.mode } : {}), sha256: meta.sha256 || '', totalBytes: meta.totalBytes || 0, fileCount: entries.length, installedAt: new Date().toISOString() }, null, 2)}\n`;
    writeExclusive(path.join(stagingDir, '.dlc-meta.json'), Buffer.from(metaJson, 'utf8'));
    if (targetExists) {
      backupDir = path.join(dlcDir, `.backup-${manifest.id}-${process.pid}-${nonce}`);
      fs.renameSync(targetDir, backupDir);
      try {
        fs.renameSync(stagingDir, targetDir);
        stagingDir = null;
        if (manifest.id === 'wallpaper-scene-engine' && manifest.kind === 'engine-dlc') {
          const prevCacheDir = path.join(backupDir, 'rendered-cache');
          if (fs.existsSync(prevCacheDir)) {
            const cacheStat = fs.lstatSync(prevCacheDir);
            if (cacheStat.isSymbolicLink() || !cacheStat.isDirectory()) throw new Error('refused_symlink_migration');
            assertSafeEngineRuntimeCacheDir(prevCacheDir, 'refused_symlink_migration');
            fs.renameSync(prevCacheDir, path.join(targetDir, 'rendered-cache'));
          }
        }
      } catch (error) {
        try {
          if (fs.existsSync(targetDir)) removeTree(targetDir);
          fs.renameSync(backupDir, targetDir);
        } catch {}
        backupDir = null;
        throw error;
      }
      removeTree(backupDir);
      backupDir = null;
    } else {
      fs.renameSync(stagingDir, targetDir);
      stagingDir = null;
    }
    deps.clearMigrationTombstone(manifest.id, dlcDir);
    return { ok: true, id: manifest.id, version: manifest.version, manifest, fileCount: entries.length, totalBytes: meta.totalBytes || 0, sha256: meta.sha256 || '', installDir: targetDir };
  } catch (error) {
    return { ok: false, error: String(error?.message || 'dlc_extract_failed') };
  } finally {
    removeTree(stagingDir);
    removeTree(backupDir);
  }
}
