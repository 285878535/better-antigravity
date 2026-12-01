// Obsidian Prism — Wave L live-scene 自愈协调器（并发合并 + 切槽/主题/开关重校）
import { WORKSHOP_ID_RE } from '../../vendor/wallpaper/media-security.mjs';

/** 构建可合并并发目标的 live-scene 自愈协调器。 */
export function createWeSceneReconciler(deps) {
  const {
    isDisposed,
    isTestEnv,
    hasLiveReconcileMocks,
    allowMockWgcReady,
    getConfig,
    getActiveTheme,
    normalizeSlotName,
    getLiveSceneState,
    setLiveSlotState,
    toPublicLiveScene,
    getSlotMediaUrl,
    wgcRunner,
    weBridge,
    isSceneDlcInstalled,
    resolveSteamSceneItem,
    prepareSceneProps,
    buildProjectMeta,
    buildLiveSceneDescriptor,
    stopLiveBridgeClean,
  } = deps;

  let reconcileInFlight = null;
  let reconcileSeq = 0;
  let reconcileDesired = null;

  return function reconcileActiveLiveScene(reason = 'reconcile', optsArg = {}) {
    if (isDisposed()) return Promise.resolve({ ok: false, code: 'service-disposed' });
    if (isTestEnv && !hasLiveReconcileMocks) return Promise.resolve({ ok: false, skipped: true, reason: 'test_env_guard' });
    reconcileSeq += 1;
    reconcileDesired = { seq: reconcileSeq, reason, optsArg };
    if (reconcileInFlight) {
      return reconcileInFlight.then(() => reconcileActiveLiveScene(reconcileDesired.reason, reconcileDesired.optsArg));
    }
    const run = (async () => {
      let lastRes = { ok: true, action: 'noop' };
      while (reconcileDesired) {
        const goal = reconcileDesired;
        const mySeq = goal.seq;
        const cfg = getConfig();
        const rawTheme = goal.optsArg?.activeTheme || (typeof getActiveTheme === 'function' ? getActiveTheme() : '') || 'dark';
        const effSlot = cfg?.syncLightDarkSlot ? 'dark' : normalizeSlotName(rawTheme);
        const sc = cfg?.slots?.[effSlot];
        const wid = sc?.source?.kind === 'steam' ? String(sc?.source?.steamId || '').trim() : '';
        const curLive = typeof getLiveSceneState === 'function' ? getLiveSceneState() : null;
        if (!cfg?.enabled || sc?.mediaType !== 'live-scene' || !WORKSHOP_ID_RE.test(wid)) {
          if (curLive || wgcRunner?.getActiveBridge?.()) {
            await stopLiveBridgeClean({ closeWeWindow: true, standby: true, reason: goal.reason });
            lastRes = { ok: true, action: 'standby', slot: effSlot };
          } else {
            lastRes = { ok: true, action: 'noop', slot: effSlot };
          }
          if (reconcileDesired?.seq === mySeq) break;
          continue;
        }
        if (curLive?.workshopId === wid && wgcRunner?.getActiveBridge?.()?.workshopId === wid) {
          curLive.slot = effSlot;
          lastRes = { ok: true, action: 'kept', slot: effSlot, liveScene: toPublicLiveScene ? toPublicLiveScene(curLive) : curLive };
          if (reconcileDesired?.seq === mySeq) break;
          continue;
        }
        if (!isSceneDlcInstalled()) {
          lastRes = { ok: false, code: 'scene-dlc-required', slot: effSlot };
          if (reconcileDesired?.seq === mySeq) break;
          continue;
        }
        const item = resolveSteamSceneItem(wid);
        if (!item.ok) { lastRes = { ok: false, code: item.code, slot: effSlot }; if (reconcileDesired?.seq === mySeq) break; continue; }
        if (item.info.type !== 'scene') { lastRes = { ok: false, code: 'steam-item-not-scene', slot: effSlot }; if (reconcileDesired?.seq === mySeq) break; continue; }
        if (!wgcRunner || typeof wgcRunner.startLiveBridge !== 'function') {
          lastRes = { ok: false, code: 'wgc_runner_unavailable', slot: effSlot };
          if (reconcileDesired?.seq === mySeq) break;
          continue;
        }
        const envInfo = await weBridge.detectEnvironment(false).catch(() => null);
        if (isDisposed()) return { ok: false, code: 'service-disposed' };
        if (reconcileDesired?.seq !== mySeq) continue;
        const wgcReady = Boolean((envInfo?.supported !== false && (envInfo?.wgcAvailable || wgcRunner.isWgcBridgeReady?.())) || (allowMockWgcReady && wgcRunner.isWgcBridgeReady?.()));
        if (!wgcReady) { lastRes = { ok: false, code: 'wgc_bridge_missing', slot: effSlot }; if (reconcileDesired?.seq === mySeq) break; continue; }
        const { overrideProps, wePayload, propsSource, explicitReset } = prepareSceneProps(wid, item.info.projectJsonPath, {
          lang: goal.optsArg?.lang || 'zh-CN', weExe: envInfo?.weExe || '', projectMeta: buildProjectMeta(item.info.projectJsonPath, item.itemRealDir),
        });
        const previewUrl = typeof getSlotMediaUrl === 'function' ? (getSlotMediaUrl(effSlot) || '') : '';
        const startRes = await wgcRunner.startLiveBridge({
          workshopId: wid, projectJsonPath: item.info.projectJsonPath, projectDir: item.itemRealDir || '',
          weExe: envInfo?.weExe, ffmpegExe: envInfo?.ffmpegExe, preferredEncoder: envInfo?.preferredEncoder || 'libx264',
          width: goal.optsArg?.width || 1920, height: goal.optsArg?.height || 1080, fps: goal.optsArg?.fps || 30,
          savedProps: overrideProps, ...(propsSource !== 'default' || explicitReset ? { wePayload } : {}), previewUrl,
        }).catch((err) => ({ ok: false, code: 'wgc_start_exception', error: String(err?.message || err) }));
        if (isDisposed()) {
          await stopLiveBridgeClean({ closeWeWindow: true, standby: false });
          return { ok: false, code: 'service-disposed' };
        }
        const cfgNow = getConfig();
        const themeNow = reconcileDesired?.optsArg?.activeTheme || (typeof getActiveTheme === 'function' ? getActiveTheme() : '') || 'dark';
        const slotNow = cfgNow?.syncLightDarkSlot ? 'dark' : normalizeSlotName(themeNow);
        const scNow = cfgNow?.slots?.[slotNow];
        const widNow = scNow?.source?.kind === 'steam' ? String(scNow?.source?.steamId || '').trim() : '';
        if (reconcileDesired?.seq !== mySeq || !cfgNow?.enabled || scNow?.mediaType !== 'live-scene' || widNow !== wid) {
          if (reconcileDesired?.seq !== mySeq) continue;
          await stopLiveBridgeClean({ closeWeWindow: true, standby: true, reason: 'superseded' });
          lastRes = { ok: true, action: 'standby', slot: slotNow };
          break;
        }
        if (!startRes?.ok) {
          lastRes = { ok: false, code: startRes?.code || 'wgc_start_failed', error: startRes?.error || 'Failed to start WGC live bridge', slot: effSlot };
          break;
        }
        const liveScene = buildLiveSceneDescriptor(startRes, wid);
        setLiveSlotState?.(effSlot, liveScene);
        lastRes = { ok: true, action: 'started', slot: effSlot, liveScene: toPublicLiveScene ? toPublicLiveScene(getLiveSceneState?.() || liveScene) : liveScene };
        if (reconcileDesired?.seq === mySeq) break;
      }
      return lastRes;
    })().finally(() => { if (reconcileInFlight === run) reconcileInFlight = null; });
    reconcileInFlight = run;
    return run;
  };
}
