// Obsidian Prism 通道专属本地后端服务懒启停管理器（Omni / Sidebar / Thought / Wallpaper / Suggester，无原型 Mixin）
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { OmniServer } from '../../vendor/omni-viewer/omni-server.mjs';
import { PKG_VERSION, SIDEBAR_BINDING } from './constants.mjs';
import { detectActiveThemeFromConfig } from './wallpaper-theme-rpc.mjs';
import registry from '../channels/registry.cjs';
import { refreshLegacyLlmState } from './prism-dock-actions.mjs';

async function disposeService(service) {
  const dispose = service?.dispose || service?.close || service?.stop;
  try { await dispose?.call(service); } catch {}
}

export class ChannelServiceManager {
  constructor({
    rootDir = '',
    getCdp = () => null,
    log = () => {},
    pickActiveSidebarHostEntry = () => null,
    onOmniServerStarted = null,
    onSidebarServiceStarted = null,
    omniExecHooks = null,
    sidebarService = null,
    thoughtService = null,
    wallpaperService = null,
    wallpaperStudioServer = null,
    suggesterService = null,
    sidecarDataDir = '',
    dlcDir = '',
  } = {}) {
    this._rootDir = rootDir;
    this._sidecarDataDir = typeof sidecarDataDir === 'string' && sidecarDataDir.trim() ? path.resolve(sidecarDataDir.trim()) : '';
    this._dlcDir = typeof dlcDir === 'string' && dlcDir.trim() ? path.resolve(dlcDir.trim()) : '';
    this._getCdp = getCdp;
    this._log = log;
    this._pickActiveSidebarHostEntry = pickActiveSidebarHostEntry;
    this._onOmniServerStarted = onOmniServerStarted;
    this._onSidebarServiceStarted = onSidebarServiceStarted;
    this._omniExecHooks = omniExecHooks;

    this.omniServer = null;
    this._omniServerPromise = null;
    this.sidebarService = sidebarService;
    this._sidebarServicePromise = null;
    this._sidebarStopped = false;
    this._lazyThoughtService = thoughtService;
    this._thoughtServicePromise = null;
    this._thoughtStopped = false;
    this._suggesterTranslator = null;
    this._lazyWallpaperService = wallpaperService;
    this._wallpaperServicePromise = null;
    this._wallpaperStopped = false;
    this.wallpaperStudioServer = wallpaperStudioServer;
    this._lazySuggesterService = suggesterService;
    this._suggesterServicePromise = null;
    this._suggesterStopped = false;
    this._disposing = false;
  }

  setRootDir(dir) {
    this._rootDir = dir;
    this.wallpaperStudioServer?.setRootDir?.(dir);
  }

  attachWallpaperStudioServer(server) {
    this.wallpaperStudioServer = server || null;
  }

  async startWallpaperStudioServer() {
    if (this._wallpaperStopped || !this.wallpaperStudioServer) {
      return { started: false, port: 0 };
    }
    return this.wallpaperStudioServer.start();
  }

  async stopWallpaperStudioServer() {
    if (!this.wallpaperStudioServer) return;
    await this.wallpaperStudioServer.stop?.().catch?.(() => {});
  }

  markStarted() {
    this._disposing = false;
    this._sidebarStopped = false;
    this._thoughtStopped = false;
    this._wallpaperStopped = false;
    this._suggesterStopped = false;
    if (this._rootDir) {
      try { refreshLegacyLlmState({ channelServices: this }, this._rootDir); } catch {}
    }
  }

  markStopping() {
    this._disposing = true;
    this._sidebarStopped = true;
    this._thoughtStopped = true;
    this._wallpaperStopped = true;
    this._suggesterStopped = true;
  }

  getSidebarServerMeta() {
    const cdp = this._getCdp?.();
    return {
      binding: SIDEBAR_BINDING,
      version: cdp?.PLUGIN_VERSION || PKG_VERSION,
      schemaVersion: 2,
      serviceReady:
        !this._sidebarStopped &&
        typeof this.sidebarService?.handleRpc === 'function' &&
        !this.sidebarService.getBootDiagnostic?.(),
    };
  }

  async loadTranslator() {
    const { ThoughtTranslatorService } = await import('../../vendor/thought-translator/translator-service.mjs');
    return ThoughtTranslatorService;
  }

  async ensureThoughtService() {
    if (this._disposing) return null;
    if (this._lazyThoughtService) return this._lazyThoughtService;
    if (this._thoughtServicePromise) return this._thoughtServicePromise;
    this._thoughtServicePromise = (async () => {
      const ThoughtTranslatorService = await this.loadTranslator();
      if (this._disposing) return null;
      this._lazyThoughtService = new ThoughtTranslatorService({
        getLanguage: () => this._getCdp?.()?.readConfig?.()?.language || '',
        allowInsecureHttp: false,
        allowPrivateIp: false,
      });
      return this._lazyThoughtService;
    })();
    try {
      return await this._thoughtServicePromise;
    } finally {
      this._thoughtServicePromise = null;
    }
  }

  async stopThoughtService() {
    this._thoughtStopped = true;
    await this._thoughtServicePromise?.catch(() => null);
    const service = this._lazyThoughtService;
    this._lazyThoughtService = null;
    await disposeService(service);
  }

  reloadLlmConfig() {
    if (this._lazyThoughtService) this._lazyThoughtService._config = null;
    if (this._suggesterTranslator) this._suggesterTranslator._config = null;
    if (this._lazySuggesterService) this._lazySuggesterService._configCache = null;
  }

  async resolveSuggesterTranslator() {
    if (this._suggesterStopped) return null;
    if (!this._thoughtStopped) return this.ensureThoughtService();
    if (this._suggesterTranslator) return this._suggesterTranslator;
    const ThoughtTranslatorService = await this.loadTranslator();
    if (this._suggesterStopped) return null;
    if (!this._thoughtStopped) return this.ensureThoughtService();
    return (this._suggesterTranslator ||= new ThoughtTranslatorService({ allowInsecureHttp: false, allowPrivateIp: false }));
  }

  syncOptionalServices(cfg) {
    const aiEnabled = registry.shouldEnableSuggester(cfg);
    this._thoughtStopped = !aiEnabled || cfg.thoughtTranslate === 'off' || cfg.thoughtTranslate === false;
    this._suggesterStopped = !aiEnabled;
    this._sidebarStopped = cfg.sidebarStudio !== 'on';
    const oldTransport = !this._thoughtStopped ? this._suggesterTranslator : null;
    if (oldTransport) this._suggesterTranslator = null;
    return Promise.all([
      oldTransport && disposeService(oldTransport),
      this._thoughtStopped && this.stopThoughtService(),
      this._suggesterStopped && this.stopSuggesterService(),
      this._sidebarStopped && this.stopSidebarService(),
    ]);
  }

  async ensureWallpaperService() {
    if (this._wallpaperStopped) return null;
    if (this._lazyWallpaperService) return this._lazyWallpaperService;
    if (this._wallpaperServicePromise) return this._wallpaperServicePromise;
    this._wallpaperServicePromise = (async () => {
      const svcPath = path.join(this._rootDir, 'vendor', 'wallpaper', 'wallpaper-service.mjs');
      if (!fs.existsSync(svcPath)) return null;
      const mod = await import(pathToFileURL(svcPath).href);
      const factory = mod?.createWallpaperService || mod?.default;
      if (this._wallpaperStopped || typeof factory !== 'function') return null;
      const sidecarDataDir = this._sidecarDataDir || path.join(os.homedir(), '.gemini', 'antigravity', 'sidecar_data', 'obsidian-prism');
      const dlcDir = this._dlcDir || path.join(sidecarDataDir, 'dlc');
      const svc = factory({
        logger: (m) => this._log(m),
        rootDir: this._rootDir,
        pluginDir: this._rootDir,
        sidecarDataDir,
        baseDir: sidecarDataDir,
        dlcDir,
        ...(this._rootDir ? { legacyDlcDir: path.join(this._rootDir, 'dlc') } : {}),
        getActiveTheme: () => detectActiveThemeFromConfig(this._getCdp?.()),
      });
      if (this._wallpaperStopped) {
        try {
          if (typeof svc?.dispose === 'function') await svc.dispose();
        } catch {}
        return null;
      }
      this._lazyWallpaperService = svc;
      return svc;
    })();
    try {
      return await this._wallpaperServicePromise;
    } finally {
      this._wallpaperServicePromise = null;
    }
  }

  async ensureSuggesterService() {
    if (this._suggesterStopped) return null;
    if (this._lazySuggesterService) return this._lazySuggesterService;
    if (this._suggesterServicePromise) return this._suggesterServicePromise;
    this._suggesterServicePromise = (async () => {
      const svcPath = path.join(this._rootDir, 'vendor', 'prompt-suggester', 'suggester-service.mjs');
      if (!fs.existsSync(svcPath)) return null;
      const mod = await import(pathToFileURL(svcPath).href);
      const factory = mod?.createPromptSuggesterService || mod?.default;
      if (this._suggesterStopped || typeof factory !== 'function') return null;
      const svc = factory({ getTranslatorService: () => this.resolveSuggesterTranslator() });
      if (this._suggesterStopped) {
        try {
          if (typeof svc?.dispose === 'function') await svc.dispose();
        } catch {}
        return null;
      }
      this._lazySuggesterService = svc;
      return svc;
    })();
    try {
      return await this._suggesterServicePromise;
    } finally {
      this._suggesterServicePromise = null;
    }
  }

  async ensureSidebarService() {
    if (this._sidebarStopped) return null;
    if (this.sidebarService) return this.sidebarService;
    if (this._sidebarServicePromise) return this._sidebarServicePromise;
    this._sidebarServicePromise = (async () => {
      const svcPath = path.join(this._rootDir, 'vendor', 'sidebar-studio', 'sidebar-service.mjs');
      if (!fs.existsSync(svcPath)) return null;
      const mod = await import(pathToFileURL(svcPath).href);
      const Ctor = mod?.SidebarStudioService || mod?.default;
      if (this._sidebarStopped || typeof Ctor !== 'function') return null;

      let hostAdapter = null;
      const adapterPath = path.join(this._rootDir, 'vendor', 'sidebar-studio', 'live-host-adapter.mjs');
      if (fs.existsSync(adapterPath)) {
        try {
          const adapterMod = await import(pathToFileURL(adapterPath).href);
          if (typeof adapterMod?.createLiveHostAdapter === 'function') {
            hostAdapter = adapterMod.createLiveHostAdapter({
              logger: (m) => this._log(m),
              evaluateInHost: async (expr, timeoutMs = 4500) => {
                const entry = this._pickActiveSidebarHostEntry();
                if (!entry || entry.session.closed) return { ok: false, error: 'no-verified-host-window' };
                return entry.session.evaluate(expr, true, timeoutMs);
              },
            });
          }
        } catch {}
      }

      if (this._sidebarStopped) return null;
      const svc = new Ctor({
        logger: (m) => this._log(m),
        hostAdapter,
        getLanguage: () => this._getCdp?.()?.readConfig?.()?.language || '',
      });
      this.sidebarService = svc;
      this._onSidebarServiceStarted?.(svc);
      return svc;
    })();
    try {
      return await this._sidebarServicePromise;
    } finally {
      this._sidebarServicePromise = null;
    }
  }

  async stopSidebarService() {
    this._sidebarStopped = true;
    await this._sidebarServicePromise?.catch(() => null);
    const service = this.sidebarService;
    this.sidebarService = null;
    await disposeService(service);
  }

  async ensureOmniServer() {
    if (this.omniServer && this.omniServer.running) return this.omniServer;
    if (this._omniServerPromise) return this._omniServerPromise;
    this._omniServerPromise = (async () => {
      const srv = new OmniServer({ rootDir: this._rootDir, execHooks: this._omniExecHooks });
      await srv.start();
      this.omniServer = srv;
      this._onOmniServerStarted?.(srv);
      return srv;
    })();
    try {
      return await this._omniServerPromise;
    } finally {
      this._omniServerPromise = null;
    }
  }

  async stopOmniServer() {
    if (!this.omniServer) return;
    const oldSrv = this.omniServer;
    this.omniServer = null;
    this._omniServerPromise = null;
    await oldSrv.stop?.().catch?.(() => {});
  }

  async stopSuggesterService() {
    this._suggesterStopped = true;
    await this._suggesterServicePromise?.catch(() => null);
    const service = this._lazySuggesterService;
    const translator = this._suggesterTranslator;
    this._lazySuggesterService = null;
    this._suggesterTranslator = null;
    await disposeService(service);
    await disposeService(translator);
  }

  async disposeAll() {
    this.markStopping();
    await this.stopThoughtService();
    await this.stopOmniServer();
    await this.stopWallpaperStudioServer();
    await this.stopSidebarService();
    await this._wallpaperServicePromise?.catch(() => null);
    if (this._lazyWallpaperService) {
      const wp = this._lazyWallpaperService;
      this._lazyWallpaperService = null;
      try {
        if (typeof wp.dispose === 'function') await wp.dispose();
      } catch {}
    }
    await this.stopSuggesterService();
  }
}
