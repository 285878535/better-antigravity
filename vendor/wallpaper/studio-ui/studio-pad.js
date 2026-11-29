// Obsidian Prism — Wallpaper Studio SVG 图标工厂、黄金三件套程序化缩略图、2D 光影板与游标滑块（挂载 window.__prismStudio.pad）
(function () {
  'use strict';
  const PS = (window.__prismStudio = window.__prismStudio || {});
  const SVG_NS = 'http://www.w3.org/2000/svg';

  const ICON_SPECS = Object.freeze({
    hud: [
      { tag: 'rect', attrs: { x: 3, y: 5, width: 18, height: 14, rx: 7 } },
      { tag: 'circle', attrs: { cx: 9, cy: 12, r: 2.2 } },
      { tag: 'path', attrs: { d: 'M14 12h4' } },
    ],
    plus: [{ tag: 'path', attrs: { d: 'M12 5v14M5 12h14' } }],
    trash: [{ tag: 'path', attrs: { d: 'M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3' } }],
    eye: [
      { tag: 'path', attrs: { d: 'M2 12s3.8-6.5 10-6.5S22 12 22 12s-3.8 6.5-10 6.5S2 12 2 12z' } },
      { tag: 'circle', attrs: { cx: 12, cy: 12, r: 2.8 } },
    ],
    split: [
      { tag: 'rect', attrs: { x: 3, y: 4, width: 18, height: 16, rx: 2.5 } },
      { tag: 'path', attrs: { d: 'M12 3v18' } },
    ],
    chevron: [{ tag: 'path', attrs: { d: 'M6 9l6 6 6-6' } }],
    starOutline: [{ tag: 'polygon', attrs: { points: '12 2.8 14.9 8.7 21.4 9.6 16.7 14.2 17.8 20.6 12 17.5 6.2 20.6 7.3 14.2 2.6 9.6 9.1 8.7 12 2.8' } }],
    starFilled: [{ tag: 'polygon', attrs: { points: '12 2.8 14.9 8.7 21.4 9.6 16.7 14.2 17.8 20.6 12 17.5 6.2 20.6 7.3 14.2 2.6 9.6 9.1 8.7 12 2.8', fill: 'currentColor' } }],
    close: [{ tag: 'path', attrs: { d: 'M18 6L6 18M6 6l12 12' } }],
    steam: [
      { tag: 'circle', attrs: { cx: 12, cy: 12, r: 9 } },
      { tag: 'circle', attrs: { cx: 15, cy: 9.5, r: 2.3 } },
      { tag: 'circle', attrs: { cx: 9, cy: 14.8, r: 1.8 } },
      { tag: 'path', attrs: { d: 'M13.2 11l-2.8 2.4M3.5 12.6l3.9 1.6' } },
    ],
    film: [
      { tag: 'rect', attrs: { x: 3, y: 5, width: 18, height: 14, rx: 2.5 } },
      { tag: 'polygon', attrs: { points: '10 9.5 15.5 12 10 14.5', fill: 'currentColor', stroke: 'none' } },
    ],
    stageMelt: [
      { tag: 'rect', attrs: { x: 2.5, y: 4, width: 19, height: 16, rx: 3 } },
      { tag: 'rect', attrs: { x: 4.5, y: 6.2, width: 4.4, height: 11.6, rx: 1, fill: 'currentColor', 'fill-opacity': '0.32', stroke: 'none' } },
      { tag: 'line', attrs: { x1: 11, y1: 6.2, x2: 11, y2: 17.8, 'stroke-opacity': '0.82' } },
      { tag: 'line', attrs: { x1: 14.4, y1: 7.4, x2: 14.4, y2: 16.6, 'stroke-opacity': '0.45' } },
    ],
    stageIsland: [
      { tag: 'rect', attrs: { x: 2.5, y: 4, width: 19, height: 16, rx: 3, 'stroke-opacity': '0.38' } },
      { tag: 'rect', attrs: { x: 4.8, y: 6.6, width: 4.4, height: 10.8, rx: 1.4, fill: 'currentColor', 'fill-opacity': '0.24' } },
      { tag: 'rect', attrs: { x: 11, y: 6.6, width: 7.8, height: 10.8, rx: 1.7, fill: 'currentColor', 'fill-opacity': '0.24' } },
    ],
    stageAperture: [
      { tag: 'path', attrs: { d: 'M4 8.8V5.6A1.6 1.6 0 0 1 5.6 4h3.2M15.2 4h3.2A1.6 1.6 0 0 1 20 5.6v3.2M20 15.2v3.2a1.6 1.6 0 0 1-1.6 1.6h-3.2M8.8 20H5.6A1.6 1.6 0 0 1 4 18.4v-3.2' } },
      { tag: 'path', attrs: { d: 'M12 8.6v6.8M8.6 12h6.8' } },
    ],
    reset: [
      { tag: 'path', attrs: { d: 'M4.5 10a7.5 7.5 0 1 1 1.6 6.7' } },
      { tag: 'polyline', attrs: { points: '4.5 5.2 4.5 10.2 9.5 10.2' } },
    ],
  });

  function createSvgIcon(specList, size) {
    const s = size || 14;
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('width', String(s));
    svg.setAttribute('height', String(s));
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.9');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    for (const item of specList) {
      const el = document.createElementNS(SVG_NS, item.tag);
      for (const [k, v] of Object.entries(item.attrs)) el.setAttribute(k, String(v));
      svg.appendChild(el);
    }
    return svg;
  }

  function setNodeIcon(container, specName, size) {
    if (!container) return;
    while (container.firstChild) container.removeChild(container.firstChild);
    const spec = ICON_SPECS[specName];
    if (spec) container.appendChild(createSvgIcon(spec, size));
  }

  // 黄金三件套 1：黑曜焦散（暗场丝绸折射焦散）
  function drawObsidianCausticsStatic(canvas, isLight) {
    const w = 240;
    const h = 150;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const accent = PS.state.getSkinAccentRgb();

    const bg = ctx.createLinearGradient(0, 0, w, h);
    if (isLight) {
      bg.addColorStop(0, '#1a2030');
      bg.addColorStop(0.55, '#111623');
      bg.addColorStop(1, '#090b11');
    } else {
      bg.addColorStop(0, '#07090e');
      bg.addColorStop(0.5, '#0d1322');
      bg.addColorStop(1, '#090b12');
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 6; i++) {
      const t = i / 5;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 6) {
        const nx = x / w;
        const y = h * (0.24 + t * 0.52) + Math.sin(nx * 5.2 + i * 0.9) * 18 + Math.cos(nx * 2.4 - i) * 9;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = `rgba(${accent[0]}, ${accent[1]}, ${accent[2]}, ${0.14 + (1 - Math.abs(t - 0.45)) * 0.28})`;
      ctx.lineWidth = 3.2 - t * 1.4;
      ctx.stroke();
    }

    const glow = ctx.createRadialGradient(w * 0.66, h * 0.36, 4, w * 0.66, h * 0.36, 98);
    glow.addColorStop(0, `rgba(${Math.min(255, accent[0] + 70)}, ${Math.min(255, accent[1] + 65)}, 255, 0.38)`);
    glow.addColorStop(0.55, 'rgba(92, 130, 210, 0.12)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
  }

  // 黄金三件套 2：晴昼百叶离线兜底缩略图（和纸墙 + 日光百叶光影 + 香槟金环）
  function drawDaylightBlindsStatic(canvas) {
    const w = 240;
    const h = 150;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const wall = ctx.createLinearGradient(0, 0, w, h);
    wall.addColorStop(0, '#f8f3e9');
    wall.addColorStop(0.55, '#efe5d4');
    wall.addColorStop(1, '#e1d3bd');
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.translate(w * 0.5, h * 0.5);
    ctx.rotate(-0.46);
    for (let y = -h; y < h; y += 22) {
      ctx.fillStyle = 'rgba(255, 252, 244, 0.56)';
      ctx.fillRect(-w, y, w * 2, 11);
      ctx.fillStyle = 'rgba(130, 102, 72, 0.11)';
      ctx.fillRect(-w, y + 11, w * 2, 7);
    }
    ctx.restore();

    ctx.beginPath();
    ctx.arc(w * 0.68, h * 0.58, 30, 0, Math.PI * 2);
    ctx.strokeStyle = '#c9a063';
    ctx.lineWidth = 5.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(w * 0.68, h * 0.58, 28, -1.1, 0.6);
    ctx.strokeStyle = 'rgba(255, 248, 232, 0.85)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // 黄金三件套 3：液态云母（双极性余弦光场与折射透镜）
  function drawLiquidMicaStatic(canvas, isLight) {
    const w = 240;
    const h = 150;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const base = ctx.createLinearGradient(0, 0, w, h);
    if (isLight) {
      base.addColorStop(0, '#e8eef7');
      base.addColorStop(0.5, '#f2ece3');
      base.addColorStop(1, '#dbe4f2');
    } else {
      base.addColorStop(0, '#121826');
      base.addColorStop(0.5, '#1e2738');
      base.addColorStop(1, '#262129');
    }
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);

    const spots = isLight
      ? [[0.28, 0.34, 92, 'rgba(116,154,224,0.34)'], [0.74, 0.62, 86, 'rgba(214,162,126,0.34)']]
      : [[0.3, 0.36, 95, 'rgba(98,142,226,0.34)'], [0.72, 0.64, 88, 'rgba(206,144,114,0.28)']];
    for (const [ux, uy, rad, col] of spots) {
      const g = ctx.createRadialGradient(w * ux, h * uy, 4, w * ux, h * uy, rad);
      g.addColorStop(0, col);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }

    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.5, 38, 0, Math.PI * 2);
    ctx.strokeStyle = isLight ? 'rgba(255, 255, 255, 0.82)' : 'rgba(255, 255, 255, 0.26)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }

  function drawXYPad() {
    const canvas = PS.app.dom['xy-pad-canvas'];
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 20 || rect.height < 20) return;

    const { state, XY_ANCHORS, clamp, getActiveSlot, isSlotLight, maxSafeExposureForBlur } = PS.state;
    const cssW = Math.max(200, Math.round(rect.width));
    const cssH = Math.max(116, Math.round(rect.height));
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const isLightSkin = state.hostTheme === 'light';
    const slot = getActiveSlot();
    const slotIsLight = isSlotLight();
    const pad = 12;
    const innerW = cssW - pad * 2;
    const innerH = cssH - pad * 2;

    ctx.save();
    ctx.scale(dpr, dpr);
    const cs = getComputedStyle(document.documentElement);
    ctx.fillStyle = cs.getPropertyValue('--pad-bg').trim() || (isLightSkin ? '#e7edf6' : '#101219');
    ctx.fillRect(0, 0, cssW, cssH);

    ctx.fillStyle = isLightSkin ? 'rgba(15, 23, 42, 0.16)' : 'rgba(255, 255, 255, 0.16)';
    for (let r = 0; r <= 4; r++) {
      for (let c = 0; c <= 10; c++) {
        ctx.fillRect(pad + (c / 10) * innerW - 0.75, pad + (r / 4) * innerH - 0.75, 1.5, 1.5);
      }
    }

    ctx.save();
    ctx.beginPath();
    ctx.rect(pad, pad, innerW, innerH);
    ctx.clip();
    const boundaryPts = [];
    ctx.beginPath();
    for (let i = 0; i <= 14; i++) {
      const ny = i / 14;
      const bx = pad + ((maxSafeExposureForBlur(ny * 24, slotIsLight) - 0.05) / 0.9) * innerW;
      const by = pad + (1 - ny) * innerH;
      boundaryPts.push({ x: bx, y: by });
      if (i === 0) ctx.moveTo(bx, by);
      else ctx.lineTo(bx, by);
    }
    ctx.lineTo(pad + innerW, pad);
    ctx.lineTo(pad + innerW, pad + innerH);
    ctx.closePath();

    if (slot.advanced.wcagLock) {
      const boost = state.xyGuardPulse ? 0.1 : 0;
      ctx.fillStyle = isLightSkin ? `rgba(180, 109, 30, ${0.12 + boost})` : `rgba(244, 207, 134, ${0.12 + boost})`;
      ctx.fill();
      ctx.strokeStyle = isLightSkin ? `rgba(180, 109, 30, ${0.56 + boost})` : `rgba(244, 207, 134, ${0.58 + boost})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      boundaryPts.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
      ctx.stroke();
    } else {
      ctx.strokeStyle = isLightSkin ? 'rgba(180, 109, 30, 0.36)' : 'rgba(244, 207, 134, 0.36)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      boundaryPts.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();

    for (const p of XY_ANCHORS[state.activeSlot] || XY_ANCHORS.dark) {
      const px = pad + clamp((p.exposure - 0.05) / 0.9, 0, 1) * innerW;
      const py = pad + (1 - clamp(p.blurPx / 24, 0, 1)) * innerH;
      const near = Math.abs(slot.exposure - p.exposure) < 0.025 && Math.round(slot.blurPx) === p.blurPx;
      ctx.beginPath();
      ctx.arc(px, py, near ? 4.2 : 3.2, 0, Math.PI * 2);
      ctx.fillStyle = near ? (isLightSkin ? '#1d58d8' : '#8cb7ff') : (isLightSkin ? 'rgba(15, 23, 42, 0.34)' : 'rgba(255, 255, 255, 0.38)');
      ctx.fill();
    }

    const cx = pad + clamp((slot.exposure - 0.05) / 0.9, 0, 1) * innerW;
    const cy = pad + (1 - clamp(slot.blurPx / 24, 0, 1)) * innerH;
    ctx.strokeStyle = isLightSkin ? 'rgba(29, 88, 216, 0.30)' : 'rgba(140, 183, 255, 0.34)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad, cy);
    ctx.lineTo(pad + innerW, cy);
    ctx.moveTo(cx, pad);
    ctx.lineTo(cx, pad + innerH);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, 7.5, 0, Math.PI * 2);
    ctx.fillStyle = isLightSkin ? '#ffffff' : '#101219';
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = cs.getPropertyValue('--primary').trim() || '#2e62cc';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, 2.3, 0, Math.PI * 2);
    ctx.fillStyle = isLightSkin ? '#0f172a' : '#f4f5f8';
    ctx.fill();
    ctx.restore();
  }

  function bindXYPad() {
    const dom = PS.app.dom;
    const canvas = dom['xy-pad-canvas'];
    if (!canvas) return;
    const {
      state, XY_ANCHORS, clamp, getActiveSlot, getSlotMeta, isSlotLight,
      maxSafeExposureForBlur, minSafeReadingMask, recordCurrentMediaRecipe, wakeIfDisabled,
    } = PS.state;

    let dragging = false;
    let lastClientX = 0;
    let lastClientY = 0;

    function updateFromNormalized(nx, ny, shiftKey) {
      const slot = getActiveSlot();
      const meta = getSlotMeta(state.activeSlot);
      let exposure = clamp(0.05 + nx * 0.9, 0.05, 0.95);
      let blurPx = clamp(ny * 24, 0, 24);
      let matchedPreset = slot.preset;

      if (!shiftKey) {
        let snapped = false;
        for (const p of XY_ANCHORS[state.activeSlot] || XY_ANCHORS.dark) {
          if (Math.hypot((exposure - p.exposure) / 0.9, (blurPx - p.blurPx) / 24) < 0.058) {
            exposure = p.exposure;
            blurPx = p.blurPx;
            matchedPreset = p.preset;
            snapped = true;
            break;
          }
        }
        if (!snapped && blurPx < 1.1) blurPx = 0;
      }

      let clamped = false;
      if (slot.advanced.wcagLock) {
        const maxSafe = maxSafeExposureForBlur(blurPx, isSlotLight());
        if (exposure > maxSafe) { exposure = maxSafe; clamped = true; }
      }

      slot.exposure = Math.round(exposure * 100) / 100;
      slot.blurPx = Math.round(blurPx);
      slot.preset = matchedPreset;
      meta.userAdjustedBlur = slot.blurPx > 0;

      const targetMask = clamp(0.96 - slot.exposure * 0.34, 0.45, 0.96);
      slot.advanced.zonalReadingMask = Math.round((slot.advanced.wcagLock ? Math.max(targetMask, minSafeReadingMask(slot.exposure, slot.blurPx, isSlotLight())) : targetMask) * 100) / 100;
      state.xyGuardPulse = clamped;
      dom['xy-guard-pill'].classList.toggle('is-hidden', !clamped);
      recordCurrentMediaRecipe();
      PS.app.renderMoodBar();
      PS.app.renderDarkroom();
      PS.api.scheduleConfigSync();
    }

    function applyPointer(ev, isMove) {
      const rect = canvas.getBoundingClientRect();
      const pad = 12;
      const innerW = Math.max(1, rect.width - pad * 2);
      const innerH = Math.max(1, rect.height - pad * 2);
      const slot = getActiveSlot();
      let nx;
      let ny;
      if (isMove && ev.shiftKey) {
        nx = clamp(clamp((slot.exposure - 0.05) / 0.9, 0, 1) + ((ev.clientX - lastClientX) / innerW) * 0.25, 0, 1);
        ny = clamp(clamp(slot.blurPx / 24, 0, 1) + (-(ev.clientY - lastClientY) / innerH) * 0.25, 0, 1);
      } else {
        nx = clamp((ev.clientX - rect.left - pad) / innerW, 0, 1);
        ny = clamp(1 - (ev.clientY - rect.top - pad) / innerH, 0, 1);
      }
      lastClientX = ev.clientX;
      lastClientY = ev.clientY;
      updateFromNormalized(nx, ny, ev.shiftKey);
    }

    canvas.addEventListener('pointerdown', (ev) => {
      if (ev.button !== 0) return;
      dragging = true;
      state.isDragging = true;
      try { canvas.setPointerCapture(ev.pointerId); } catch {}
      lastClientX = ev.clientX;
      lastClientY = ev.clientY;
      wakeIfDisabled();
      PS.app.renderTopbar();
      applyPointer(ev, false);
    });
    canvas.addEventListener('pointermove', (ev) => { if (dragging) applyPointer(ev, true); });
    const endDrag = () => {
      if (!dragging) return;
      dragging = false;
      state.isDragging = false;
      state.xyGuardPulse = false;
      dom['xy-guard-pill'].classList.add('is-hidden');
      drawXYPad();
      void PS.api.commitConfigImmediate();
    };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);
    canvas.addEventListener('lostpointercapture', endDrag);

    canvas.addEventListener('keydown', (ev) => {
      const stepX = ev.shiftKey ? 0.01 / 0.9 : 0.04 / 0.9;
      const stepY = ev.shiftKey ? 1 / 24 : 2 / 24;
      const slot = getActiveSlot();
      let nx = clamp((slot.exposure - 0.05) / 0.9, 0, 1);
      let ny = clamp(slot.blurPx / 24, 0, 1);
      if (ev.key === 'ArrowRight') nx = clamp(nx + stepX, 0, 1);
      else if (ev.key === 'ArrowLeft') nx = clamp(nx - stepX, 0, 1);
      else if (ev.key === 'ArrowUp') ny = clamp(ny + stepY, 0, 1);
      else if (ev.key === 'ArrowDown') ny = clamp(ny - stepY, 0, 1);
      else return;
      ev.preventDefault();
      wakeIfDisabled();
      PS.app.renderTopbar();
      updateFromNormalized(nx, ny, ev.shiftKey);
      void PS.api.commitConfigImmediate();
    });
  }

  function renderVernierSlider(el, value, min, max, labelEl) {
    if (!el) return;
    const pct = PS.state.clamp((value - min) / (max - min), 0, 1) * 100;
    const fill = el.querySelector('.vernier-fill');
    const thumb = el.querySelector('.vernier-thumb');
    if (fill) fill.style.width = `${pct.toFixed(2)}%`;
    if (thumb) thumb.style.left = `${pct.toFixed(2)}%`;
    el.setAttribute('aria-valuenow', String(Math.round(value)));
    if (labelEl) labelEl.textContent = `${Math.round(value)}%`;
  }

  function bindVernierSlider(el, min, max, getVal, setVal) {
    if (!el) return;
    const { state, clamp } = PS.state;
    let dragging = false;
    const updateFromClientX = (clientX) => {
      const rect = el.getBoundingClientRect();
      const ratio = clamp((clientX - rect.left) / Math.max(1, rect.width), 0, 1);
      setVal(Math.round(min + ratio * (max - min)), false);
    };
    el.addEventListener('pointerdown', (ev) => {
      if (ev.button !== 0) return;
      dragging = true;
      state.isDragging = true;
      el.classList.add('is-dragging');
      try { el.setPointerCapture(ev.pointerId); } catch {}
      updateFromClientX(ev.clientX);
    });
    el.addEventListener('pointermove', (ev) => { if (dragging) updateFromClientX(ev.clientX); });
    const finish = () => {
      if (!dragging) return;
      dragging = false;
      state.isDragging = false;
      el.classList.remove('is-dragging');
      setVal(getVal(), true);
    };
    el.addEventListener('pointerup', finish);
    el.addEventListener('pointercancel', finish);
    el.addEventListener('lostpointercapture', finish);
    el.addEventListener('keydown', (ev) => {
      const step = ev.shiftKey ? 1 : 3;
      let next = getVal();
      if (ev.key === 'ArrowRight' || ev.key === 'ArrowUp') next += step;
      else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowDown') next -= step;
      else if (ev.key === 'Home') next = min;
      else if (ev.key === 'End') next = max;
      else return;
      ev.preventDefault();
      setVal(clamp(next, min, max), true);
    });
  }

  PS.pad = {
    ICON_SPECS, createSvgIcon, setNodeIcon,
    drawObsidianCausticsStatic, drawDaylightBlindsStatic, drawLiquidMicaStatic,
    drawObsidianFacetsStatic: drawObsidianCausticsStatic,
    drawMonolithMeridianStatic: drawLiquidMicaStatic,
    drawXYPad, bindXYPad, renderVernierSlider, bindVernierSlider,
  };
})();
