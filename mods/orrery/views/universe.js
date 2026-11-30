// Orrery Full-Bleed Infinite Spatial Cosmic Canvas (`role: "universe"`).
// Zero bottom taskbar — 100% edge-to-edge living deep space where Spaces, orbiting
// Agents, Note Slates, AND open Terminal / App / Note windows all share ONE continuous
// pannable & zoomable cosmic world:
//   - Laptop Trackpad 2-finger scroll : Silky 360° 2D panning (zero vertical/horizontal mode flipping!)
//   - Pinch / Ctrl+Scroll / Cmd+Scroll / Alt+Scroll / Mouse Wheel : Smooth cursor-anchored zoom (30%–100%)
//   - Overview Toggle (Alt+Z / Cmd+Shift+Z / HUD button) : Smooth animated Fit-All overview <-> 100%
//   - Click + drag empty space        : Unified world-space pan clamped to cosmic bounds (zero start jump)
//   - Double-click empty space        : Smooth animated glide back to 100% home
//   - Bottom-left Command Dock        : Always-on-top `≡ | +` (`menubtn.js`)
//   - Bottom-right Spatial Instrument : Unified translucent HUD (blocked, overview, zoom, tile, ssh, clock)

import { div } from "gpui-kit";
import { h_flex } from "gpui-base";
import { agents, focused, hc, panes, run, settings, spaces, terminals, theme, window as win } from "herdr";
import { computePlanetPositions, renderCosmos } from "../cosmos.js";
import {
  agentActivity,
  agentName,
  agentTooltip,
  buildGitBySpace,
  clampCameraToBounds,
  clampZoom,
  CLEAR,
  closeContextPopup,
  closeLauncherPopup,
  ensureMenuButtonOnTop,
  findDefaultTerminal,
  focusNextBlocked,
  formatClockHHMM,
  getBottomSafeMargin,
  getTopSafeMargin,
  getUiZoom,
  getWorldBounds,
  groupSubAgents,
  isFocusMode,
  isNoteVisible,
  LIVE_ZOOM_MIN,
  machineStatusInfo,
  MIN_ZOOM,
  MONO,
  moveNoteObject,
  moveWorldWindowCoords,
  noteTitle,
  openContextPopup,
  openNoteWindow,
  openSpaceTerminalAsync,
  openTabTerminalAsync,
  openTerminalWindow,
  openToolWindow,
  pruneOpenWindows,
  readCamera,
  readGitInfo,
  readMachinesList,
  readNotesList,
  readOpenNotes,
  readOpenTools,
  readOpenWins,
  readSpacePositions,
  reconcileOverlaysOnMount,
  reconcileWindowsToViewport,
  setSpaceWorldPos,
  setViewportDims,
  shortFolder,
  sortAgentsByUrgency,
  spaceDisplayName,
  spaceTooltip,
  spawnTerminalInSpace,
  suspendAllLiveOverlays,
  syncLiveOverlaysToCamera,
  tabTooltip,
  terminalDisplayName,
  tileAllOpenWindows,
  TOOL_META,
  TOOL_ORDER,
  windowToLayout,
  withAlpha,
  writeCamera,
} from "../state.js";

const CLOSE_RED = "#c43e2b";
const PAN_THRESHOLD = 4;
const DRAG_THRESHOLD = 5;

function stopProp(_e, cx) {
  cx.stop_propagation();
}

function dismissPopups() {
  closeLauncherPopup(false);
  closeContextPopup();
}

function cancelSettleTimer(view) {
  if (view._camSyncTimer) {
    try {
      view._camSyncTimer.cancel();
    } catch (_err) {
      // Ignore already-finished timer
    }
    view._camSyncTimer = null;
  }
}

export function cancelCameraAnim(view) {
  if (view._camAnimTimer) {
    try {
      view._camAnimTimer.cancel();
    } catch (_err) {
      // Ignore already-finished timer
    }
    view._camAnimTimer = null;
  }
}

// Smooth cubic ease-out camera glide between any two `(camX, camY, zoom)` states.
export function animateCameraTo(view, targetCam, c, onLand = null) {
  const vpW = Math.max(480, view.vpW || 1600);
  const vpH = Math.max(320, view.vpH || 1000);
  const startZoom = typeof view.zoom === "number" && Number.isFinite(view.zoom) ? view.zoom : 1.0;
  const startCamX = view.camX || 0;
  const startCamY = view.camY || 0;
  const target = clampCameraToBounds(
    targetCam.camX ?? 0,
    targetCam.camY ?? 0,
    targetCam.zoom ?? 1.0,
    vpW,
    vpH,
    { snapToOne: (targetCam.zoom ?? 1.0) >= LIVE_ZOOM_MIN }
  );

  const zoomDelta = Math.abs(target.zoom - startZoom);
  const panDist = Math.hypot(target.camX - startCamX, target.camY - startCamY);

  const finish = (landCx) => {
    view.camX = target.camX;
    view.camY = target.camY;
    view.zoom = target.zoom;
    if (target.zoom >= LIVE_ZOOM_MIN) {
      view.activeZoomTerm = null;
    }
    const saved = writeCamera(target.camX, target.camY, target.zoom);
    view._lastCamSeq = saved.seq || view._lastCamSeq || 0;
    syncLiveOverlaysToCamera(target, vpW, vpH);
    if (typeof onLand === "function") {
      onLand(landCx, target);
    }
    landCx?.notify?.();
  };

  cancelSettleTimer(view);
  cancelCameraAnim(view);

  if ((zoomDelta < 0.004 && panDist < 3) || !c?.timer?.every) {
    finish(c);
    return;
  }

  dismissPopups();
  suspendAllLiveOverlays();
  view.activeZoomTerm = null;

  // Interpolate world viewport center linearly while zooming geometrically (zero curved wobble!)
  const startWcx = (vpW / 2 - startCamX) / Math.max(0.1, startZoom);
  const startWcy = (vpH / 2 - startCamY) / Math.max(0.1, startZoom);
  const endWcx = (vpW / 2 - target.camX) / Math.max(0.1, target.zoom);
  const endWcy = (vpH / 2 - target.camY) / Math.max(0.1, target.zoom);

  const durationMs = Math.round(Math.max(180, Math.min(310, 165 + panDist * 0.1 + zoomDelta * 200)));
  const startedAt = Date.now();

  view._camAnimTimer = c.timer.every(16, (tickCx) => {
    if (view._closed || isFocusMode()) {
      cancelCameraAnim(view);
      return;
    }
    const elapsed = Date.now() - startedAt;
    const t = Math.min(1, elapsed / durationMs);
    if (t >= 1) {
      cancelCameraAnim(view);
      finish(tickCx);
      return;
    }
    const ease = 1 - Math.pow(1 - t, 3);
    const curZ = startZoom * Math.pow(target.zoom / Math.max(0.1, startZoom), ease);
    const curWcx = startWcx + (endWcx - startWcx) * ease;
    const curWcy = startWcy + (endWcy - startWcy) * ease;
    const clamped = clampCameraToBounds(vpW / 2 - curWcx * curZ, vpH / 2 - curWcy * curZ, curZ, vpW, vpH, {
      snapToOne: false,
    });
    view.camX = clamped.camX;
    view.camY = clamped.camY;
    view.zoom = clamped.zoom;
    tickCx.notify();
  });
}

// One-click / Alt+Z Mission-Control Overview toggle: fits all spaces, notes & windows cleanly in view,
// or smoothly glides back to 100% home when already zoomed out.
export function toggleOverview(view, c) {
  if (!view || isFocusMode()) return;
  const vpW = Math.max(480, view.vpW || 1600);
  const vpH = Math.max(320, view.vpH || 1000);
  const curZ = typeof view.zoom === "number" && Number.isFinite(view.zoom) ? view.zoom : 1.0;

  if (curZ < 0.94) {
    animateCameraTo(view, { camX: 0, camY: 0, zoom: 1.0 }, c);
    return;
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  const include = (x0, y0, x1, y1) => {
    if (x0 < minX) minX = x0;
    if (y0 < minY) minY = y0;
    if (x1 > maxX) maxX = x1;
    if (y1 > maxY) maxY = y1;
  };

  const spList = spaces() || [];
  const planetPos = computePlanetPositions(spList, vpW, vpH, readSpacePositions());
  for (const pos of planetPos) {
    include(pos.x - (pos.orbitRx || 140) - 40, pos.y - (pos.orbitRy || 90) - 40, pos.x + (pos.orbitRx || 140) + 40, pos.y + (pos.orbitRy || 90) + 70);
  }
  for (const n of readNotesList()) {
    include(n.x - 12, n.y - 12, n.x + 190, n.y + 100);
  }
  for (const rec of Object.values(readOpenWins())) {
    if (rec) include(rec.wx, rec.wy, rec.wx + (rec.width || 600), rec.wy + (rec.height || 400));
  }
  for (const rec of Object.values(readOpenTools())) {
    if (rec && !rec.minimized) include(rec.wx, rec.wy, rec.wx + (rec.width || 440), rec.wy + (rec.height || 520));
  }
  for (const rec of Object.values(readOpenNotes())) {
    if (rec && !rec.minimized) include(rec.wx, rec.wy, rec.wx + (rec.width || 440), rec.wy + (rec.height || 340));
  }

  if (!Number.isFinite(minX) || !Number.isFinite(maxX)) {
    animateCameraTo(view, { camX: Math.round(vpW * 0.2), camY: Math.round(vpH * 0.2), zoom: 0.6 }, c);
    return;
  }

  const pad = 72;
  const topSafe = getTopSafeMargin() + 24;
  const botSafe = getBottomSafeMargin() + 24;
  const boxW = Math.max(360, maxX - minX + pad * 2);
  const boxH = Math.max(260, maxY - minY + pad * 2);
  const availW = Math.max(320, vpW - 48);
  const availH = Math.max(200, vpH - topSafe - botSafe);
  const fitZ = clampZoom(Math.min(0.68, Math.max(MIN_ZOOM, Math.min(availW / boxW, availH / boxH))), false);
  const cxW = (minX + maxX) / 2;
  const cyW = (minY + maxY) / 2;
  const targetCamX = Math.round(vpW / 2 - cxW * fitZ);
  const targetCamY = Math.round(topSafe + availH / 2 - cyW * fitZ);

  animateCameraTo(view, { camX: targetCamX, camY: targetCamY, zoom: fitZ }, c);
}

// Compute the minimum camera shift at 100% zoom so a world-space window fits comfortably
// inside the viewport — expands around where the user clicked instead of teleporting to center.
function computeControlledWindowTarget(view, rec, vpW, vpH) {
  const startZoom = typeof view.zoom === "number" && Number.isFinite(view.zoom) ? view.zoom : 1.0;
  const startCamX = view.camX || 0;
  const startCamY = view.camY || 0;
  const topSafe = getTopSafeMargin();
  const wx = rec.wx || 0;
  const wy = rec.wy || 0;
  const ww = Math.min(Math.max(220, vpW - 12), Math.max(220, rec.width || 600));
  const wh = Math.min(Math.max(140, vpH - topSafe - 8), Math.max(140, rec.height || 400));
  const twx = wx + ww / 2;
  const twy = wy + wh / 2;

  const scx0 = twx * startZoom + startCamX;
  const scy0 = twy * startZoom + startCamY;
  let idealCamX = scx0 - twx;
  let idealCamY = scy0 - twy;

  const marginX = Math.max(12, Math.min(32, Math.floor((vpW - ww) / 4)));
  const marginTop = Math.max(topSafe, Math.min(36, Math.floor((vpH - wh) / 4)));
  const marginBot = Math.max(12, Math.min(36, Math.floor((vpH - wh) / 4)));

  if (ww <= vpW - marginX * 2) {
    const left = idealCamX + wx;
    const right = left + ww;
    if (left < marginX) idealCamX += marginX - left;
    else if (right > vpW - marginX) idealCamX -= right - (vpW - marginX);
  } else {
    idealCamX = vpW / 2 - twx;
  }

  if (wh <= vpH - marginTop - marginBot) {
    const top = idealCamY + wy;
    const bottom = top + wh;
    if (top < marginTop) idealCamY += marginTop - top;
    else if (bottom > vpH - marginBot) idealCamY -= bottom - (vpH - marginBot);
  } else {
    idealCamY = Math.max(topSafe, (vpH - wh) / 2) - wy;
  }

  const target = clampCameraToBounds(idealCamX, idealCamY, 1.0, vpW, vpH, { snapToOne: true });
  return { target, twx, twy, scx0, scy0 };
}

export function animateCameraToWindow(view, kind, id, c) {
  if (!view || !id) return false;
  const rec =
    kind === "terminal"
      ? readOpenWins()[id]
      : kind === "tool"
        ? readOpenTools()[id]
        : kind === "note"
          ? readOpenNotes()[id]
          : null;
  if (!rec) return false;

  const vpW = Math.max(480, view.vpW || 1600);
  const vpH = Math.max(320, view.vpH || 1000);
  const startZoom = typeof view.zoom === "number" && Number.isFinite(view.zoom) ? view.zoom : 1.0;
  const startCamX = view.camX || 0;
  const startCamY = view.camY || 0;
  const { target, twx, twy, scx0, scy0 } = computeControlledWindowTarget(view, rec, vpW, vpH);

  const zoomDelta = Math.abs(target.zoom - startZoom);
  const panDist = Math.hypot(target.camX - startCamX, target.camY - startCamY);

  const landInteractive = (landCx) => {
    view.camX = target.camX;
    view.camY = target.camY;
    view.zoom = target.zoom;
    view.activeZoomTerm = null;
    const saved = writeCamera(target.camX, target.camY, target.zoom);
    view._lastCamSeq = saved.seq || view._lastCamSeq || 0;
    syncLiveOverlaysToCamera(target, vpW, vpH, {
      focusTerminal: kind === "terminal" ? id : null,
    });
    if (kind === "terminal") {
      if (!readOpenWins()[id]?.overlayId) {
        openTerminalWindow(id, { vpW, vpH, cam: target });
      } else {
        run("pane.focus", { terminal: id });
      }
    } else if (kind === "tool") {
      openToolWindow(id, vpW, vpH, { cam: target });
    } else if (kind === "note") {
      openNoteWindow(id, { vpW, vpH, cam: target, autoFocus: true });
    }
    landCx?.notify?.();
  };

  cancelSettleTimer(view);
  cancelCameraAnim(view);

  if ((zoomDelta < 0.004 && panDist < 4) || !c?.timer?.every) {
    landInteractive(c);
    return true;
  }

  dismissPopups();
  suspendAllLiveOverlays();
  view.activeZoomTerm = null;

  const endScx = twx * target.zoom + target.camX;
  const endScy = twy * target.zoom + target.camY;
  const durationMs = Math.round(Math.max(180, Math.min(320, 170 + panDist * 0.12 + zoomDelta * 200)));
  const startedAt = Date.now();

  view._camAnimTimer = c.timer.every(16, (tickCx) => {
    if (view._closed || isFocusMode()) {
      cancelCameraAnim(view);
      return;
    }
    const elapsed = Date.now() - startedAt;
    const t = Math.min(1, elapsed / durationMs);
    if (t >= 1) {
      cancelCameraAnim(view);
      landInteractive(tickCx);
      return;
    }
    const ease = 1 - Math.pow(1 - t, 3);
    const curZ = startZoom * Math.pow(target.zoom / Math.max(0.1, startZoom), ease);
    const curScx = scx0 + (endScx - scx0) * ease;
    const curScy = scy0 + (endScy - scy0) * ease;
    const clamped = clampCameraToBounds(curScx - twx * curZ, curScy - twy * curZ, curZ, vpW, vpH, {
      snapToOne: false,
    });
    view.camX = clamped.camX;
    view.camY = clamped.camY;
    view.zoom = clamped.zoom;
    tickCx.notify();
  });

  return true;
}

function scheduleCameraSync(view, c, delayMs = 160) {
  cancelSettleTimer(view);
  const vpW = Math.max(480, view.vpW || 1600);
  const vpH = Math.max(320, view.vpH || 1000);
  if (c?.timer?.after) {
    view._camSyncTimer = c.timer.after(delayMs, (asyncCx) => {
      view._camSyncTimer = null;
      const cam = { camX: view.camX || 0, camY: view.camY || 0, zoom: view.zoom || 1.0 };
      const saved = writeCamera(cam.camX, cam.camY, cam.zoom);
      view._lastCamSeq = saved.seq || view._lastCamSeq || 0;
      syncLiveOverlaysToCamera(cam, vpW, vpH);
      asyncCx.notify();
    });
  } else {
    const cam = { camX: view.camX || 0, camY: view.camY || 0, zoom: view.zoom || 1.0 };
    const saved = writeCamera(cam.camX, cam.camY, cam.zoom);
    view._lastCamSeq = saved.seq || view._lastCamSeq || 0;
    syncLiveOverlaysToCamera(cam, vpW, vpH);
  }
}

export function applyCameraZoomAt(view, deltaY, anchorX, anchorY, c, deltaX = 0, opts = {}) {
  const dy = typeof deltaY === "number" && Number.isFinite(deltaY) ? deltaY : 0;
  const dx = typeof deltaX === "number" && Number.isFinite(deltaX) ? deltaX : 0;
  const isTrackpad = Boolean(opts?.isTrackpad);
  const touchPhase = typeof opts?.touchPhase === "string" ? opts.touchPhase : "";
  const forceMode = opts?.forceMode === "zoom" || opts?.forceMode === "pan" ? opts.forceMode : null;

  // Track gesture lifecycle cleanly so trackpad momentum never remounts/unmounts overlays mid-glide!
  const now = Date.now();
  if (!view._wheelGesture) {
    view._wheelGesture = { endedAt: 0, lastAt: 0 };
  }
  const g = view._wheelGesture;
  if (touchPhase === "started" || now - g.lastAt > 260) {
    g.endedAt = 0;
  }
  g.lastAt = now;

  if (touchPhase === "ended" || touchPhase === "cancelled") {
    g.endedAt = now;
    if (Math.abs(dy) < 0.25 && Math.abs(dx) < 0.25) {
      if (view._camSyncTimer) scheduleCameraSync(view, c, 120);
      return;
    }
  } else if (g.endedAt > 0 && Math.abs(dy) < 0.35 && Math.abs(dx) < 0.35) {
    // Sub-pixel tail of macOS/Linux momentum — let settle timer finish cleanly
    return;
  }

  // Natural spatial desktop mapping:
  //   - Explicit forceMode ("zoom" from Pinch/Ctrl/Cmd/Alt+scroll or buttons, "pan" from Shift+wheel)
  //   - Trackpad plain 2-finger scroll -> silky 360° 2D panning (like Figma / Miro / Freeform!)
  //   - Discrete mouse wheel -> cursor-anchored zoom
  const gestureMode = forceMode || (isTrackpad ? "pan" : "zoom");

  if (Math.abs(dy) < 0.01 && Math.abs(dx) < 0.01) return;

  const oldZoom = typeof view.zoom === "number" && Number.isFinite(view.zoom) ? view.zoom : 1.0;
  const oldCamX = view.camX || 0;
  const oldCamY = view.camY || 0;
  const vpW = Math.max(480, view.vpW || 1600);
  const vpH = Math.max(320, view.vpH || 1000);

  if (gestureMode === "pan") {
    const panDX = Math.max(-280, Math.min(280, dx));
    const panDY = isTrackpad ? Math.max(-280, Math.min(280, dy)) : 0;
    const clamped = clampCameraToBounds(oldCamX + panDX, oldCamY + panDY, oldZoom, vpW, vpH, {
      snapToOne: false,
    });
    if (clamped.camX === oldCamX && clamped.camY === oldCamY) return;
    dismissPopups();
    cancelSettleTimer(view);
    cancelCameraAnim(view);
    suspendAllLiveOverlays();
    view.camX = clamped.camX;
    view.camY = clamped.camY;
    scheduleCameraSync(view, c, g.endedAt > 0 ? 130 : 170);
    c?.notify?.();
    return;
  }

  if (Math.abs(dy) < 0.01) return;

  // Continuous exponential zoom tuned for both pinch/trackpad (smooth pixel delta) and discrete mouse wheel
  const clampedDy = Math.max(-240, Math.min(240, dy));
  const sensitivity = opts?.isPinchLike ? 0.0042 : isTrackpad ? 0.0034 : 0.0024;
  const factor = Math.exp(clampedDy * sensitivity);
  const zoomingIn = dy > 0;
  const newZoom = clampZoom(oldZoom * factor, zoomingIn);
  if (Math.abs(newZoom - oldZoom) < 0.0001) return;

  const mx = typeof anchorX === "number" ? anchorX : Math.round(vpW / 2);
  const my = typeof anchorY === "number" ? anchorY : Math.round(vpH / 2);

  // Pin exact world coordinate under pointer, clamped strictly to cosmic world bounds
  const worldX = (mx - oldCamX) / oldZoom;
  const worldY = (my - oldCamY) / oldZoom;
  const clamped = clampCameraToBounds(mx - worldX * newZoom, my - worldY * newZoom, newZoom, vpW, vpH, {
    snapToOne: zoomingIn,
  });

  dismissPopups();
  cancelSettleTimer(view);
  cancelCameraAnim(view);
  suspendAllLiveOverlays();

  // Keep camera purely in-memory during active wheel/pinch ticks (zero cross-overlay setShared storm)
  view.zoom = clamped.zoom;
  view.camX = clamped.camX;
  view.camY = clamped.camY;
  if (clamped.zoom >= LIVE_ZOOM_MIN) {
    view.activeZoomTerm = null;
  }

  const settleDelay = g.endedAt > 0 ? 120 : clamped.zoom >= LIVE_ZOOM_MIN ? 170 : 150;
  scheduleCameraSync(view, c, settleDelay);
  c?.notify?.();
}

export function applyCameraPinchAt(view, delta, anchorX, anchorY, c, phase = "") {
  const rawDelta = typeof delta === "number" && Number.isFinite(delta) ? delta : 0;
  const p = typeof phase === "string" ? phase.toLowerCase() : "";

  if (p === "ended" || p === "cancelled") {
    if (Math.abs(rawDelta) < 0.0005) {
      scheduleCameraSync(view, c, 90);
      return;
    }
  }

  if (Math.abs(rawDelta) < 0.0005) return;

  const oldZoom = typeof view.zoom === "number" && Number.isFinite(view.zoom) ? view.zoom : 1.0;
  const oldCamX = view.camX || 0;
  const oldCamY = view.camY || 0;
  const vpW = Math.max(480, view.vpW || 1600);
  const vpH = Math.max(320, view.vpH || 1000);

  // GPUI PinchEvent.delta carries native trackpad magnification delta (positive = expand/zoom in,
  // negative = pinch/zoom out). `exp(delta * 1.15)` is symmetric and strictly positive.
  const clampedDelta = Math.max(-0.5, Math.min(0.5, rawDelta));
  const factor = Math.exp(clampedDelta * 1.15);
  const zoomingIn = clampedDelta > 0;
  const newZoom = clampZoom(oldZoom * factor, zoomingIn);
  if (Math.abs(newZoom - oldZoom) < 0.0001) return;

  const mx = typeof anchorX === "number" && Number.isFinite(anchorX) ? anchorX : Math.round(vpW / 2);
  const my = typeof anchorY === "number" && Number.isFinite(anchorY) ? anchorY : Math.round(vpH / 2);

  const worldX = (mx - oldCamX) / oldZoom;
  const worldY = (my - oldCamY) / oldZoom;
  const clamped = clampCameraToBounds(mx - worldX * newZoom, my - worldY * newZoom, newZoom, vpW, vpH, {
    snapToOne: zoomingIn,
  });

  dismissPopups();
  cancelSettleTimer(view);
  cancelCameraAnim(view);
  suspendAllLiveOverlays();

  view.zoom = clamped.zoom;
  view.camX = clamped.camX;
  view.camY = clamped.camY;
  if (clamped.zoom >= LIVE_ZOOM_MIN) {
    view.activeZoomTerm = null;
  }

  const settleDelay = p === "ended" || p === "cancelled" ? 90 : clamped.zoom >= LIVE_ZOOM_MIN ? 150 : 140;
  scheduleCameraSync(view, c, settleDelay);
  c?.notify?.();
}

const ORRERY_ALT_KEYS = new Set(["space", "a", "r", "o", "t", "m", "z", "f", "e", "g", "n", "-", "=", "0", "up", "down"]);
const ORRERY_CTRL_SHIFT_KEYS = new Set(["f", "g", "c"]);

function mapKeyEventToHcKey(e) {
  if (!e) return null;
  const k = typeof e.key === "string" ? e.key.toLowerCase() : "";
  const mods = e.modifiers || {};

  if (mods.platform) return null;
  if (mods.alt && !mods.control && ORRERY_ALT_KEYS.has(k)) return null;
  if (mods.control && mods.shift && !mods.alt && ORRERY_CTRL_SHIFT_KEYS.has(k)) return null;

  if (mods.control && mods.alt && typeof e.key_char === "string" && e.key_char.length === 1) {
    return e.key_char === " " ? "space" : e.key_char;
  }

  const specialMap = {
    enter: "enter",
    return: "enter",
    escape: "esc",
    backspace: "backspace",
    tab: "tab",
    space: "space",
    up: "up",
    down: "down",
    left: "left",
    right: "right",
    home: "home",
    end: "end",
    pageup: "pageup",
    pagedown: "pagedown",
    delete: "delete",
  };
  if (specialMap[k]) {
    if (mods.control && !mods.shift) return `ctrl+${specialMap[k]}`;
    if (mods.alt && !mods.control) return `alt+${specialMap[k]}`;
    if (
      mods.shift &&
      (k === "enter" ||
        k === "return" ||
        k === "tab" ||
        k === "up" ||
        k === "down" ||
        k === "left" ||
        k === "right" ||
        k === "home" ||
        k === "end" ||
        k === "pageup" ||
        k === "pagedown" ||
        k === "delete")
    ) {
      return `shift+${specialMap[k]}`;
    }
    return specialMap[k];
  }
  if (/^f([1-9]|1[0-2])$/.test(k)) return k;
  if (mods.control && !mods.shift && !mods.alt && k.length === 1) return `ctrl+${k}`;
  if (mods.alt && !mods.control && k.length === 1) return `alt+${k}`;
  if (typeof e.key_char === "string" && e.key_char.length === 1) {
    return e.key_char === " " ? "space" : e.key_char;
  }
  if (!mods.control && !mods.alt && !mods.platform && k.length === 1) {
    return mods.shift ? k.toUpperCase() : k;
  }
  return null;
}

function enqueueZoomTermKeys(view, addr, keys, c) {
  if (!Array.isArray(view._keyQueue)) view._keyQueue = [];
  view._keyQueue.push({ addr, keys });
  if (view._keyBusy) return;
  view._keyBusy = true;
  c.spawn(async (asyncCx) => {
    try {
      while (view._keyQueue.length > 0 && !view._closed) {
        const next = view._keyQueue.shift();
        if (!next || !next.addr || !next.keys?.length) continue;
        for (let i = 0; i < next.keys.length && !view._closed; i += 64) {
          const chunk = next.keys.slice(i, i + 64);
          try {
            await hc(["keys", next.addr, "--", ...chunk]);
          } catch (_err) {
            // ignore transient key send error
          }
        }
      }
      if (!view._closed) {
        view.refreshTermSnapshotsNow?.(asyncCx);
      }
    } finally {
      view._keyBusy = false;
    }
  });
}

function sendZoomTermKey(view, addr, e, c) {
  if (!addr || !e) return false;
  const mods = e.modifiers || {};
  const k = typeof e.key === "string" ? e.key.toLowerCase() : "";
  if ((mods.platform || (mods.control && mods.shift)) && k === "v") {
    const clip = c?.read_from_clipboard?.();
    if (typeof clip === "string" && clip.length > 0) {
      const cleaned = clip.replace(/\r/g, "");
      const chars = [...cleaned].slice(0, 512).map((ch) => {
        if (ch === "\n") return "enter";
        if (ch === "\t") return "tab";
        if (ch === " ") return "space";
        return ch;
      });
      if (chars.length > 0) {
        enqueueZoomTermKeys(view, addr, chars, c);
        return true;
      }
    }
  }
  const hcKey = mapKeyEventToHcKey(e);
  if (!hcKey) return false;
  enqueueZoomTermKeys(view, addr, [hcKey], c);
  return true;
}

function resetCameraHome(view, c) {
  animateCameraTo(view, { camX: 0, camY: 0, zoom: 1.0 }, c);
}

function cancelActiveDrag(view, c) {
  if (view.winCardDrag) {
    view.winCardDrag = null;
    c?.notify?.();
    return;
  }
  if (view.noteDrag) {
    view.noteDrag = null;
    c?.notify?.();
    return;
  }
  if (view.spaceDrag) {
    view.spaceDrag = null;
    c?.notify?.();
    return;
  }
  if (view.panDrag) {
    view.camX = view.panDrag.origCamX;
    view.camY = view.panDrag.origCamY;
    view.panDrag = null;
    writeCamera(view.camX, view.camY, view.zoom || 1.0);
    scheduleCameraSync(view, c, 40);
    c?.notify?.();
  }
}

function buildWorldWindowsList({
  openWins,
  openTools,
  openNotes,
  allAgents,
  allTerms,
  allSpaces,
  allPanes,
  notesMap,
  focusedTerminal,
  activeZoomTerm = null,
  baseTermFont = 14.0,
  winCardDrag,
  termSnapshots,
  zoom = 1.0,
}) {
  const list = [];
  const agentMap = new Map((allAgents || []).map((a) => [a.address, a]));
  const termMap = new Map((allTerms || []).map((t) => [t.address, t]));
  const paneMap = new Map((allPanes || []).filter((p) => p.terminal).map((p) => [p.terminal, p]));
  const spaceMap = new Map((allSpaces || []).map((s) => [s.id, s]));

  for (const [addr, rec] of Object.entries(openWins || {})) {
    if (!rec) continue;
    const isLiveMounted = Boolean(rec.overlayId) && !rec.suspended;
    const ag = agentMap.get(addr) || null;
    const tm = termMap.get(addr) || null;
    const pn = paneMap.get(addr) || null;
    const sp = ag?.space || tm?.space ? spaceMap.get(ag?.space || tm?.space) || null : null;
    const title = terminalDisplayName(addr, { ag, term: tm, pane: pn, allSpaces });
    const subtitle = sp ? spaceDisplayName(sp) : ag?.space_name || "";
    const branch = pn?.branch || sp?.branch || "";
    const folder = shortFolder(pn?.cwd || sp?.folder || "");
    const act = ag ? agentActivity(ag, termMap) : "";
    const draggingThis = Boolean(
      winCardDrag && winCardDrag.moved && winCardDrag.kind === "terminal" && winCardDrag.id === addr
    );

    const snap = termSnapshots?.get?.(addr);
    const screenLines = Array.isArray(snap?.lines) && snap.lines.length > 0 ? snap.lines : [];
    const ptyCols = snap?.cols || 0;
    const ptyRows = snap?.rows || screenLines.length || 0;
    const fallbackLines = [];
    if (act) fallbackLines.push(act);
    if (tm?.title && tm.title !== title) fallbackLines.push(tm.title);
    if (fallbackLines.length === 0) fallbackLines.push(folder || subtitle || "live terminal");

    list.push({
      kind: "terminal",
      id: addr,
      title,
      subtitle: branch || subtitle,
      meta: [subtitle, folder].filter(Boolean).join(" · "),
      screenLines,
      ptyCols,
      ptyRows,
      lines: fallbackLines,
      preview: act || folder,
      status: ag?.status || tm?.status || pn?.status || "idle",
      pinned: Boolean(ag?.pinned),
      focused: Boolean(focusedTerminal && focusedTerminal === addr),
      zoomInputFocused: Boolean(zoom < LIVE_ZOOM_MIN && activeZoomTerm && activeZoomTerm === addr),
      baseTermFont,
      wx: draggingThis ? winCardDrag.curWX : rec.wx,
      wy: draggingThis ? winCardDrag.curWY : rec.wy,
      width: rec.width,
      height: rec.height,
      isLiveMounted: isLiveMounted && !draggingThis,
      liveX: rec.x,
      liveY: rec.y,
      liveW: rec.screenW || Math.max(220, Math.round(rec.width * (zoom || 1.0))),
      liveH: rec.screenH || Math.max(140, Math.round(rec.height * (zoom || 1.0))),
      scale: rec.scale || 1.0,
    });
  }

  for (const kind of TOOL_ORDER) {
    const rec = openTools?.[kind];
    if (!rec || rec.minimized) continue;
    const isLiveMounted = Boolean(rec.overlayId) && !rec.suspended;
    const meta = TOOL_META[kind];
    const draggingThis = Boolean(
      winCardDrag && winCardDrag.moved && winCardDrag.kind === "tool" && winCardDrag.id === kind
    );
    const fleetLines =
      kind === "fleet"
        ? [
            `SPACES (${allSpaces.length})`,
            ...allSpaces.slice(0, 5).map((s) => `  ◆ ${spaceDisplayName(s)}  ${s.branch || ""}`),
            "",
            `AGENTS (${allAgents.length})`,
            ...allAgents
              .slice(0, 6)
              .map((a) => `  ${a.status === "blocked" ? "!" : "*"} ${agentName(a)}  [${a.status || "idle"}]`),
          ]
        : [kind === "changes" ? "live git diff & changes" : "workspace file explorer"];
    list.push({
      kind: "tool",
      id: kind,
      glyph: meta.glyph,
      title: meta.title,
      subtitle: "",
      meta: "desktop app",
      screenLines: fleetLines,
      lines: fleetLines,
      preview: meta.title,
      status: "idle",
      pinned: false,
      focused: false,
      baseTermFont: 13.0,
      wx: draggingThis ? winCardDrag.curWX : rec.wx,
      wy: draggingThis ? winCardDrag.curWY : rec.wy,
      width: rec.width,
      height: rec.height,
      isLiveMounted: isLiveMounted && !draggingThis,
      liveX: rec.x,
      liveY: rec.y,
      liveW: rec.screenW || Math.max(220, Math.round(rec.width * (zoom || 1.0))),
      liveH: rec.screenH || Math.max(140, Math.round(rec.height * (zoom || 1.0))),
      scale: rec.scale || 1.0,
    });
  }

  for (const [noteId, rec] of Object.entries(openNotes || {})) {
    if (!rec || rec.minimized) continue;
    const isLiveMounted = Boolean(rec.overlayId) && !rec.suspended;
    const note = notesMap.get(noteId);
    if (!note) continue;
    const draggingThis = Boolean(
      winCardDrag && winCardDrag.moved && winCardDrag.kind === "note" && winCardDrag.id === noteId
    );
    const rawLines = (note.text || "").replace(/\r/g, "").split("\n").slice(0, 48);
    list.push({
      kind: "note",
      id: noteId,
      glyph: "N",
      title: noteTitle(note, "Note"),
      subtitle: "markdown",
      meta: "scratchpad note",
      screenLines: rawLines.some((l) => l.trim()) ? rawLines : ["(empty note)"],
      lines: rawLines.filter((l) => l.trim()).slice(0, 4),
      preview: rawLines.find((l) => l.trim()) || "Scratchpad note",
      status: "done",
      pinned: false,
      focused: false,
      baseTermFont: 13.0,
      wx: draggingThis ? winCardDrag.curWX : rec.wx,
      wy: draggingThis ? winCardDrag.curWY : rec.wy,
      width: rec.width,
      height: rec.height,
      isLiveMounted: isLiveMounted && !draggingThis,
      liveX: rec.x,
      liveY: rec.y,
      liveW: rec.screenW || Math.max(200, Math.round(rec.width * (zoom || 1.0))),
      liveH: rec.screenH || Math.max(130, Math.round(rec.height * (zoom || 1.0))),
      scale: rec.scale || 1.0,
    });
  }

  return list;
}

export function renderUniverse(view, cx) {
  const t = theme() ?? {};
  const w = win() ?? { platform: "linux", buttons: false, maximized: false };
  const curUiZoom = getUiZoom();
  if (
    view._measured &&
    view._rawVpW > 120 &&
    view._rawVpH > 120 &&
    Math.abs(curUiZoom - (view._lastUiZoom || 1.0)) > 0.002
  ) {
    const nextW = Math.max(480, Math.round(view._rawVpW / curUiZoom));
    const nextH = Math.max(320, Math.round(view._rawVpH / curUiZoom));
    view._lastUiZoom = curUiZoom;
    view.vpW = nextW;
    view.vpH = nextH;
    setViewportDims(nextW, nextH);
    if (!isFocusMode()) {
      reconcileWindowsToViewport(nextW, nextH);
      const clamped = clampCameraToBounds(view.camX || 0, view.camY || 0, view.zoom || 1.0, nextW, nextH, {
        snapToOne: false,
      });
      view.camX = clamped.camX;
      view.camY = clamped.camY;
      view.zoom = clamped.zoom;
      ensureMenuButtonOnTop(nextW, nextH);
      scheduleCameraSync(view, cx, 80);
    }
  }
  const vpW = Math.max(480, view.vpW || 1600);
  const vpH = Math.max(320, view.vpH || 1000);

  // Sync in-memory camera whenever an external command (`Alt+T` tile, reset view) bumped `CAM_KEY.seq`
  const sharedCam = readCamera();
  if (
    sharedCam.seq &&
    sharedCam.seq !== (view._lastCamSeq || 0) &&
    !view.panDrag &&
    !view._camAnimTimer
  ) {
    view._lastCamSeq = sharedCam.seq;
    view.camX = sharedCam.camX;
    view.camY = sharedCam.camY;
    view.zoom = sharedCam.zoom;
    if (sharedCam.zoom >= LIVE_ZOOM_MIN) {
      view.activeZoomTerm = null;
    }
  }

  const camX = view.camX || 0;
  const camY = view.camY || 0;
  const zoom = typeof view.zoom === "number" && Number.isFinite(view.zoom) ? view.zoom : 1.0;
  const isMoved = camX !== 0 || camY !== 0 || Math.abs(zoom - 1.0) >= 0.01;
  const isOverview = zoom < 0.94;
  const isPanning = Boolean(view.panDrag);
  const isDraggingAny = Boolean(view.noteDrag || view.spaceDrag || view.panDrag || view.winCardDrag);
  const draggingNoteId = view.noteDrag?.moved ? view.noteDrag.id : null;
  const draggingSpaceId = view.spaceDrag?.moved ? view.spaceDrag.id : null;
  const draggingWinKey = view.winCardDrag?.moved
    ? `${view.winCardDrag.kind}:${view.winCardDrag.id}`
    : null;

  const allSpaces = spaces() || [];
  const activeSpace = allSpaces.find((sp) => sp.active) ?? allSpaces[0] ?? null;
  const allAgents = sortAgentsByUrgency(agents() || []);
  const allTerms = terminals() || [];
  const allPanes = panes() || [];
  const termMap = new Map(allTerms.map((x) => [x.address, x]));
  const { allSubAgents } = groupSubAgents(allAgents, allTerms);
  const foc = focused();
  const focusedTerminal = foc?.terminal || null;

  const openWins = readOpenWins();
  const openWindowAddrs = new Set(Object.keys(openWins));
  const activeZoomTerm =
    view.activeZoomTerm && view.activeZoomTerm in openWins ? view.activeZoomTerm : null;
  const openTools = readOpenTools();
  const rawNotes = readNotesList();
  const notesMap = new Map(rawNotes.map((n) => [n.id, n]));
  const openNotes = readOpenNotes();
  const gitInfo = readGitInfo();
  const gitBySpace = buildGitBySpace(allSpaces, gitInfo);
  const remoteMachines = readMachinesList().filter((m) => !m.isLocal);
  const connectedRemotes = remoteMachines.filter((m) => machineStatusInfo(m, t).connected).length;
  const anyNeedsLogin = remoteMachines.some((m) => machineStatusInfo(m, t).needsLogin);
  const anyLoadingRemote = remoteMachines.some((m) => machineStatusInfo(m, t).loading);
  const remoteStatusColor = anyNeedsLogin
    ? t.blocked || "#f06850"
    : anyLoadingRemote
      ? t.working || "#e8aa4c"
      : connectedRemotes > 0
        ? t.done || "#5ad6ba"
        : t.dim || "#54627d";
  const remoteTooltip = remoteMachines
    .map((m) => `${m.name}: ${machineStatusInfo(m, t).label}`)
    .concat("Click to open Fleet Monitor")
    .join("\n");

  const blockedCount = allAgents.filter((a) => a.status === "blocked").length;
  const visibleWinCount =
    Object.keys(openWins).length +
    Object.values(openTools).filter((r) => r && !r.minimized && (r.overlayId || r.suspended)).length +
    Object.values(openNotes).filter((r) => r && !r.minimized && (r.overlayId || r.suspended)).length;
  const clockStr = view.clockText || formatClockHHMM();

  const cosmosNotes = rawNotes.map((n) => {
    const draggingThis = Boolean(view.noteDrag && view.noteDrag.id === n.id && view.noteDrag.moved);
    return {
      id: n.id,
      title: noteTitle(n, ""),
      text: n.text || "",
      x: draggingThis ? view.noteDrag.curX : n.x,
      y: draggingThis ? view.noteDrag.curY : n.y,
      open: isNoteVisible(n.id, openNotes),
    };
  });

  const appSettings = settings?.() ?? {};
  const baseTermFont = Number(appSettings?.font_size) || 14.0;
  const worldWindows = buildWorldWindowsList({
    openWins,
    openTools,
    openNotes,
    allAgents,
    allTerms,
    allSpaces,
    allPanes,
    notesMap,
    focusedTerminal,
    activeZoomTerm,
    baseTermFont,
    winCardDrag: view.winCardDrag,
    termSnapshots: view.termSnapshots,
    zoom,
  });

  const bounds = getWorldBounds(vpW, vpH);
  const clampWX = (wx, padR = 220) => Math.max(bounds.minX + 16, Math.min(bounds.maxX - padR, Math.round(wx)));
  const clampWY = (wy, padB = 140) => Math.max(bounds.minY + 16, Math.min(bounds.maxY - padB, Math.round(wy)));

  const handlePointerMove = (e, c) => {
    if (!e?.position) return;
    const posX = windowToLayout(e.position.x);
    const posY = windowToLayout(e.position.y);
    // Quietly record pointer in world coordinates for Void Eye delayed gaze tracking (zero re-render!)
    const curZ = typeof view.zoom === "number" && view.zoom > 0.1 ? view.zoom : 1.0;
    view._pointerWorld = {
      x: Math.round((posX - (view.camX || 0)) / curZ),
      y: Math.round((posY - (view.camY || 0)) / curZ),
    };

    if (view.winCardDrag) {
      const wd = view.winCardDrag;
      const dx = posX - wd.startMouseX;
      const dy = posY - wd.startMouseY;
      if (!wd.moved && Math.hypot(dx, dy) >= DRAG_THRESHOLD) {
        wd.moved = true;
        wd.anchorMouseX = posX;
        wd.anchorMouseY = posY;
      }
      if (wd.moved) {
        const z = view.zoom || 1.0;
        const nextWX = clampWX(wd.origWX + (posX - (wd.anchorMouseX ?? wd.startMouseX)) / z, 220);
        const nextWY = clampWY(wd.origWY + (posY - (wd.anchorMouseY ?? wd.startMouseY)) / z, 140);
        if (nextWX !== wd.curWX || nextWY !== wd.curWY) {
          wd.curWX = nextWX;
          wd.curWY = nextWY;
          c?.notify?.();
        }
      }
      return;
    }

    if (view.spaceDrag) {
      const sd = view.spaceDrag;
      const dx = posX - sd.startMouseX;
      const dy = posY - sd.startMouseY;
      if (!sd.moved && Math.hypot(dx, dy) >= DRAG_THRESHOLD) {
        sd.moved = true;
        sd.anchorMouseX = posX;
        sd.anchorMouseY = posY;
      }
      if (sd.moved) {
        const z = view.zoom || 1.0;
        const nextX = clampWX(sd.origX + (posX - (sd.anchorMouseX ?? sd.startMouseX)) / z, 160);
        const nextY = clampWY(sd.origY + (posY - (sd.anchorMouseY ?? sd.startMouseY)) / z, 120);
        if (nextX !== sd.curX || nextY !== sd.curY) {
          sd.curX = nextX;
          sd.curY = nextY;
          c?.notify?.();
        }
      }
      return;
    }

    if (view.noteDrag) {
      const nd = view.noteDrag;
      const dx = posX - nd.startMouseX;
      const dy = posY - nd.startMouseY;
      if (!nd.moved && Math.hypot(dx, dy) >= DRAG_THRESHOLD) {
        nd.moved = true;
        nd.anchorMouseX = posX;
        nd.anchorMouseY = posY;
      }
      if (nd.moved) {
        const z = view.zoom || 1.0;
        const nextX = clampWX(nd.origX + (posX - (nd.anchorMouseX ?? nd.startMouseX)) / z, 200);
        const nextY = clampWY(nd.origY + (posY - (nd.anchorMouseY ?? nd.startMouseY)) / z, 100);
        if (nextX !== nd.curX || nextY !== nd.curY) {
          nd.curX = nextX;
          nd.curY = nextY;
          c?.notify?.();
        }
      }
      return;
    }

    if (view.panDrag) {
      const pd = view.panDrag;
      const dx = posX - pd.startX;
      const dy = posY - pd.startY;
      if (!pd.moved && Math.hypot(dx, dy) >= PAN_THRESHOLD) {
        pd.moved = true;
        // Anchor seamlessly at threshold crossing so panning starts from 0px with zero initial snap!
        pd.anchorX = posX;
        pd.anchorY = posY;
        cancelSettleTimer(view);
        suspendAllLiveOverlays();
      }
      if (pd.moved) {
        const moveDX = posX - (pd.anchorX ?? pd.startX);
        const moveDY = posY - (pd.anchorY ?? pd.startY);
        const clamped = clampCameraToBounds(pd.origCamX + moveDX, pd.origCamY + moveDY, view.zoom || 1.0, vpW, vpH, {
          snapToOne: false,
        });
        if (clamped.camX !== view.camX || clamped.camY !== view.camY) {
          view.camX = clamped.camX;
          view.camY = clamped.camY;
          c?.notify?.();
        }
      }
    }
  };

  const handlePointerUp = (e, c) => {
    const posX = e?.position ? windowToLayout(e.position.x) : null;
    const posY = e?.position ? windowToLayout(e.position.y) : null;

    if (view.winCardDrag) {
      const wd = view.winCardDrag;
      const z = view.zoom || 1.0;
      if (wd.moved && posX !== null && posY !== null) {
        wd.curWX = clampWX(wd.origWX + (posX - (wd.anchorMouseX ?? wd.startMouseX)) / z, 220);
        wd.curWY = clampWY(wd.origWY + (posY - (wd.anchorMouseY ?? wd.startMouseY)) / z, 140);
      }
      view.winCardDrag = null;
      if (wd.moved) {
        moveWorldWindowCoords(wd.kind, wd.id, wd.curWX, wd.curWY);
        scheduleCameraSync(view, c, 40);
      } else {
        const rec =
          wd.kind === "terminal"
            ? openWins[wd.id]
            : wd.kind === "tool"
              ? openTools[wd.id]
              : openNotes[wd.id];
        const sx = rec ? Math.round(rec.wx * z + (view.camX || 0)) : 0;
        const sy = rec ? Math.round(rec.wy * z + (view.camY || 0)) : 0;
        const sw = rec ? Math.round((rec.width || 600) * z) : 0;
        const sh = rec ? Math.round((rec.height || 400) * z) : 0;
        const topSafe = getTopSafeMargin();
        const isClipped = Boolean(rec) && (sx < 4 || sy < topSafe || sx + sw > vpW - 4 || sy + sh > vpH - 4);
        if (rec && (z < LIVE_ZOOM_MIN || isClipped || rec.suspended || !rec.overlayId)) {
          animateCameraToWindow(view, wd.kind, wd.id, c);
        } else if (wd.kind === "terminal") {
          openTerminalWindow(wd.id, { vpW, vpH });
        } else if (wd.kind === "tool") {
          openToolWindow(wd.id, vpW, vpH);
        } else if (wd.kind === "note") {
          openNoteWindow(wd.id, { vpW, vpH });
        }
      }
      c?.notify?.();
      return;
    }

    if (view.spaceDrag) {
      const sd = view.spaceDrag;
      const z = view.zoom || 1.0;
      if (sd.moved && posX !== null && posY !== null) {
        sd.curX = clampWX(sd.origX + (posX - (sd.anchorMouseX ?? sd.startMouseX)) / z, 160);
        sd.curY = clampWY(sd.origY + (posY - (sd.anchorMouseY ?? sd.startMouseY)) / z, 120);
      }
      view.spaceDrag = null;
      if (sd.moved) {
        view.lastSpaceClickMs = 0;
        view.lastSpaceClickId = "";
        setSpaceWorldPos(sd.id, sd.curX, sd.curY);
      } else if (sd.sp) {
        const now = Date.now();
        const isDbl =
          (e?.click_count ?? 0) >= 2 ||
          (view.lastSpaceClickId === sd.id &&
            typeof view.lastSpaceClickMs === "number" &&
            view.lastSpaceClickMs > 0 &&
            now - view.lastSpaceClickMs < 350);
        if (isDbl) {
          view.lastSpaceClickMs = 0;
          view.lastSpaceClickId = "";
          if (sd.id) run("space.rename", { id: sd.id });
        } else {
          view.lastSpaceClickMs = now;
          view.lastSpaceClickId = sd.id;
          dismissPopups();
          openSpaceTerminalAsync(c, sd.sp, vpW, vpH);
        }
      }
      c?.notify?.();
      return;
    }

    if (view.noteDrag) {
      const nd = view.noteDrag;
      const z = view.zoom || 1.0;
      if (nd.moved && posX !== null && posY !== null) {
        nd.curX = clampWX(nd.origX + (posX - (nd.anchorMouseX ?? nd.startMouseX)) / z, 200);
        nd.curY = clampWY(nd.origY + (posY - (nd.anchorMouseY ?? nd.startMouseY)) / z, 100);
      }
      view.noteDrag = null;
      if (nd.moved) {
        moveNoteObject(nd.id, nd.curX, nd.curY);
      } else {
        const screenX = Math.round(nd.origX * z + (view.camX || 0));
        const screenY = Math.round(nd.origY * z + (view.camY || 0));
        openNoteWindow(nd.id, { vpW, vpH, nearX: screenX, nearY: screenY });
      }
      c?.notify?.();
      return;
    }

    if (view.panDrag) {
      const pd = view.panDrag;
      view.panDrag = null;
      if (pd.moved) {
        view.lastEmptyClickMs = 0;
        view.lastEmptyClickPos = null;
        const z = view.zoom || 1.0;
        const saved = writeCamera(view.camX || 0, view.camY || 0, z);
        view._lastCamSeq = saved.seq || view._lastCamSeq || 0;
        scheduleCameraSync(view, c, 100);
      } else {
        dismissPopups();
      }
      c?.notify?.();
    }
  };

  const cosmosHandlers = {
    onPinch: (e, evCx) => {
      evCx?.stop_propagation?.();
      const delta =
        typeof e?.delta === "number"
          ? e.delta
          : typeof e?.magnification === "number"
            ? e.magnification
            : typeof e?.scale === "number"
              ? e.scale - 1
              : 0;
      const phase =
        typeof e?.phase === "string"
          ? e.phase
          : typeof e?.touch_phase === "string"
            ? e.touch_phase
            : "";
      const anchorX = typeof e?.position?.x === "number" ? windowToLayout(e.position.x) : Math.round(vpW / 2);
      const anchorY = typeof e?.position?.y === "number" ? windowToLayout(e.position.y) : Math.round(vpH / 2);
      applyCameraPinchAt(view, delta, anchorX, anchorY, evCx, phase);
    },
    onWheel: (e, evCx) => {
      const isTrackpad = !e?.delta_lines;
      const uz = getUiZoom();
      const rawDy = typeof e?.delta?.y === "number" ? e.delta.y / uz : 0;
      const rawDx = typeof e?.delta?.x === "number" ? e.delta.x / uz : 0;
      // Normalize discrete mouse wheel steps across Linux/macOS/Windows via `delta_lines` when present
      const dy = !isTrackpad && typeof e?.delta_lines?.y === "number" ? e.delta_lines.y * 36 : rawDy;
      const dx = !isTrackpad && typeof e?.delta_lines?.x === "number" ? e.delta_lines.x * 36 : rawDx;
      const anchorX = typeof e?.position?.x === "number" ? e.position.x / uz : Math.round(vpW / 2);
      const anchorY = typeof e?.position?.y === "number" ? e.position.y / uz : Math.round(vpH / 2);
      const touchPhase = typeof e?.touch_phase === "string" ? e.touch_phase : "";
      const mods = e?.modifiers || {};
      if (Math.abs(dy) < 0.01 && Math.abs(dx) < 0.01 && touchPhase !== "ended" && touchPhase !== "cancelled") {
        return;
      }

      // Pinch-to-zoom (OS-synthesized ctrl+wheel) OR Ctrl/Cmd/Alt + 2-finger scroll -> cursor-anchored zoom
      if (mods.control || mods.platform || mods.alt) {
        applyCameraZoomAt(view, dy, anchorX, anchorY, evCx, 0, {
          isTrackpad,
          isPinchLike: Boolean(mods.control && isTrackpad),
          touchPhase,
          forceMode: "zoom",
        });
      } else if (!isTrackpad && mods.shift && Math.abs(dx) < 0.01) {
        // Mouse wheel + Shift -> horizontal pan
        applyCameraZoomAt(view, 0, anchorX, anchorY, evCx, dy, {
          isTrackpad: false,
          touchPhase,
          forceMode: "pan",
        });
      } else if (isTrackpad) {
        // Laptop trackpad plain 2-finger scroll -> silky 360° 2D pan!
        applyCameraZoomAt(view, dy, anchorX, anchorY, evCx, dx, {
          isTrackpad: true,
          touchPhase,
          forceMode: "pan",
        });
      } else {
        // Discrete external mouse wheel -> cursor-anchored zoom
        applyCameraZoomAt(view, dy, anchorX, anchorY, evCx, 0, {
          isTrackpad: false,
          touchPhase,
          forceMode: "zoom",
        });
      }
    },
    onSpaceMouseDown: (sp, basePos, e, evCx) => {
      if (!sp?.id) return;
      dismissPopups();
      cancelSettleTimer(view);
      cancelCameraAnim(view);
      view.canvasFocus?.focus?.();
      view.panDrag = null;
      view.noteDrag = null;
      view.spaceDrag = null;
      view.winCardDrag = null;
      const ox = typeof basePos?.x === "number" ? basePos.x : Math.round(vpW * 0.5);
      const oy = typeof basePos?.y === "number" ? basePos.y : Math.round(vpH * 0.45);
      view.spaceDrag = {
        id: sp.id,
        sp,
        startMouseX: windowToLayout(e?.position?.x ?? 0),
        startMouseY: windowToLayout(e?.position?.y ?? 0),
        origX: ox,
        origY: oy,
        curX: ox,
        curY: oy,
        moved: false,
      };
      evCx?.notify?.();
    },
    onSpaceClick: (sp, evCx) => {
      dismissPopups();
      if (!sp) return;
      openSpaceTerminalAsync(evCx, sp, vpW, vpH);
      evCx?.notify?.();
    },
    onSpaceDoubleClick: (sp, _evCx) => {
      if (sp?.id) run("space.rename", { id: sp.id });
    },
    onSpaceRightClick: (sp, e, evCx) => {
      if (!sp?.id) return;
      evCx?.stop_propagation?.();
      view.panDrag = null;
      view.noteDrag = null;
      view.spaceDrag = null;
      view.winCardDrag = null;
      openContextPopup({
        kind: "space",
        spaceId: sp.id,
        x: typeof e?.position?.x === "number" ? windowToLayout(e.position.x) : Math.round(vpW / 2),
        y: typeof e?.position?.y === "number" ? windowToLayout(e.position.y) : Math.round(vpH / 2),
        vpW,
        vpH,
      });
    },
    onTabClick: (sp, tab, evCx) => {
      dismissPopups();
      openTabTerminalAsync(evCx, sp, tab, vpW, vpH);
      evCx?.notify?.();
    },
    onNewTab: (sp, evCx) => {
      dismissPopups();
      spawnTerminalInSpace(evCx, sp?.id || "", { vpW, vpH });
      evCx?.notify?.();
    },
    onAgentClick: (ag, evCx) => {
      dismissPopups();
      if (!ag?.address) return;
      openTerminalWindow(ag.address, { vpW, vpH });
      const rec = readOpenWins()[ag.address];
      const curZ = view.zoom || 1.0;
      const sx = rec ? Math.round(rec.wx * curZ + (view.camX || 0)) : 0;
      const sy = rec ? Math.round(rec.wy * curZ + (view.camY || 0)) : 0;
      const sw = rec ? Math.round((rec.width || 600) * curZ) : 0;
      const sh = rec ? Math.round((rec.height || 400) * curZ) : 0;
      const topSafe = getTopSafeMargin();
      const clipped = Boolean(rec) && (sx < 4 || sy < topSafe || sx + sw > vpW - 4 || sy + sh > vpH - 4);
      if (rec && (curZ < LIVE_ZOOM_MIN || clipped || rec.suspended || !rec.overlayId)) {
        animateCameraToWindow(view, "terminal", ag.address, evCx);
      }
      evCx?.notify?.();
    },
    onAgentRightClick: (ag, e, evCx) => {
      if (!ag?.address) return;
      evCx?.stop_propagation?.();
      view.panDrag = null;
      view.noteDrag = null;
      view.spaceDrag = null;
      view.winCardDrag = null;
      openContextPopup({
        kind: "agent",
        targetId: ag.address,
        x: typeof e?.position?.x === "number" ? windowToLayout(e.position.x) : Math.round(vpW / 2),
        y: typeof e?.position?.y === "number" ? windowToLayout(e.position.y) : Math.round(vpH / 2),
        vpW,
        vpH,
      });
    },
    onSubAgentClick: (sub, evCx) => {
      dismissPopups();
      if (!sub?.address) return;
      openTerminalWindow(sub.address, { vpW, vpH, tile: "center" });
      const rec = readOpenWins()[sub.address];
      if (rec && ((view.zoom || 1.0) < LIVE_ZOOM_MIN || rec.suspended || !rec.overlayId)) {
        animateCameraToWindow(view, "terminal", sub.address, evCx);
      }
      evCx?.notify?.();
    },
    onWorldWindowMouseDown: (winObj, e, evCx) => {
      if (!winObj?.id) return;
      dismissPopups();
      cancelSettleTimer(view);
      cancelCameraAnim(view);
      view.canvasFocus?.focus?.();
      view.panDrag = null;
      view.noteDrag = null;
      view.winCardDrag = {
        kind: winObj.kind,
        id: winObj.id,
        startMouseX: windowToLayout(e?.position?.x ?? 0),
        startMouseY: windowToLayout(e?.position?.y ?? 0),
        origWX: winObj.wx,
        origWY: winObj.wy,
        curWX: winObj.wx,
        curWY: winObj.wy,
        moved: false,
      };
      evCx?.notify?.();
    },
    onWorldWindowRightClick: (winObj, e, evCx) => {
      if (!winObj?.id) return;
      evCx?.stop_propagation?.();
      view.panDrag = null;
      view.noteDrag = null;
      view.spaceDrag = null;
      view.winCardDrag = null;
      openContextPopup({
        kind: "taskbar",
        targetKind: winObj.kind,
        targetId: winObj.id,
        x: typeof e?.position?.x === "number" ? windowToLayout(e.position.x) : Math.round(vpW / 2),
        y: typeof e?.position?.y === "number" ? windowToLayout(e.position.y) : Math.round(vpH / 2),
        vpW,
        vpH,
      });
    },
    onPanStart: (e, evCx) => {
      cancelSettleTimer(view);
      cancelCameraAnim(view);
      view.canvasFocus?.focus?.();
      view.noteDrag = null;
      view.spaceDrag = null;
      view.winCardDrag = null;
      if (view.activeZoomTerm) {
        view.activeZoomTerm = null;
      }
      const now = Date.now();
      const px = windowToLayout(e?.position?.x ?? 0);
      const py = windowToLayout(e?.position?.y ?? 0);
      const prevPos = view.lastEmptyClickPos;
      const closeEnough = !prevPos || Math.hypot(px - prevPos.x, py - prevPos.y) <= 12;
      const isDoubleClick =
        e?.click_count === 2 ||
        (closeEnough &&
          typeof view.lastEmptyClickMs === "number" &&
          view.lastEmptyClickMs > 0 &&
          now - view.lastEmptyClickMs < 350);
      if (isDoubleClick) {
        view.lastEmptyClickMs = 0;
        view.lastEmptyClickPos = null;
        dismissPopups();
        view.panDrag = null;
        if (isMoved) {
          resetCameraHome(view, evCx);
        }
        return;
      }
      view.lastEmptyClickMs = now;
      view.lastEmptyClickPos = { x: px, y: py };
      dismissPopups();
      view.panDrag = {
        startX: px,
        startY: py,
        origCamX: view.camX || 0,
        origCamY: view.camY || 0,
        moved: false,
      };
      evCx?.notify?.();
    },
    onPanMove: (e, evCx) => handlePointerMove(e, evCx),
    onPanEnd: (e, evCx) => handlePointerUp(e, evCx),
    onNoteMouseDown: (note, e, evCx) => {
      if (!note?.id) return;
      dismissPopups();
      cancelSettleTimer(view);
      cancelCameraAnim(view);
      view.canvasFocus?.focus?.();
      view.panDrag = null;
      view.winCardDrag = null;
      view.noteDrag = {
        id: note.id,
        startMouseX: windowToLayout(e?.position?.x ?? 0),
        startMouseY: windowToLayout(e?.position?.y ?? 0),
        origX: note.x,
        origY: note.y,
        curX: note.x,
        curY: note.y,
        moved: false,
      };
      evCx?.notify?.();
    },
    onNoteRightClick: (note, e, evCx) => {
      if (!note?.id) return;
      evCx?.stop_propagation?.();
      view.panDrag = null;
      view.noteDrag = null;
      view.spaceDrag = null;
      view.winCardDrag = null;
      openContextPopup({
        kind: "note",
        noteId: note.id,
        x: typeof e?.position?.x === "number" ? windowToLayout(e.position.x) : Math.round(vpW / 2),
        y: typeof e?.position?.y === "number" ? windowToLayout(e.position.y) : Math.round(vpH / 2),
        camX,
        camY,
        zoom,
        vpW,
        vpH,
      });
    },
    onDesktopClick: (_e, _evCx) => {
      dismissPopups();
    },
    onDesktopRightClick: (e, evCx) => {
      evCx?.stop_propagation?.();
      view.panDrag = null;
      view.noteDrag = null;
      view.spaceDrag = null;
      view.winCardDrag = null;
      openContextPopup({
        kind: "desktop",
        x: typeof e?.position?.x === "number" ? windowToLayout(e.position.x) : Math.round(vpW / 2),
        y: typeof e?.position?.y === "number" ? windowToLayout(e.position.y) : Math.round(vpH / 2),
        camX,
        camY,
        zoom,
        vpW,
        vpH,
      });
    },
    onMachineClick: (_machineName, _e, evCx) => {
      dismissPopups();
      openToolWindow("fleet", vpW, vpH);
      evCx?.notify?.();
    },
    onMachineRightClick: (machineName, e, evCx) => {
      if (!machineName) return;
      evCx?.stop_propagation?.();
      view.panDrag = null;
      view.noteDrag = null;
      view.spaceDrag = null;
      view.winCardDrag = null;
      openContextPopup({
        kind: "machine",
        machineName,
        x: typeof e?.position?.x === "number" ? windowToLayout(e.position.x) : Math.round(vpW / 2),
        y: typeof e?.position?.y === "number" ? windowToLayout(e.position.y) : Math.round(vpH / 2),
        vpW,
        vpH,
      });
    },
    onAnomalyHover: (evId, evCx) => {
      if (view.director?.dismissEvent?.(evId, Date.now())) {
        evCx?.notify?.();
      }
    },
    onBodyClick: (bodyId, evCx) => {
      if (view.director?.shatterBody?.(bodyId, Date.now())) {
        evCx?.notify?.();
      }
    },
    onSingularityClick: (evCx) => {
      if (view.director?.interactSingularity?.(Date.now())) {
        evCx?.notify?.();
      }
    },
    onLeviathanClick: (evCx) => {
      if (view.director?.interactLeviathan?.(Date.now())) {
        evCx?.notify?.();
      }
    },
    onLandmarkClick: (landmarkId, wx, wy, evCx) => {
      if (view.director?.resonateLandmark?.(landmarkId, wx, wy, Date.now())) {
        evCx?.notify?.();
      }
    },
    agentTooltip: (ag) => agentTooltip(ag, allSpaces, termMap),
    spaceTooltip: (sp) => spaceTooltip(sp, gitBySpace),
    tabTooltip: (sp, tab) => tabTooltip(sp, tab, allAgents, allTerms),
  };

  const liveSpacePositions = (() => {
    const base = readSpacePositions();
    if (view.spaceDrag?.moved && view.spaceDrag.id) {
      return {
        ...base,
        [view.spaceDrag.id]: { x: view.spaceDrag.curX, y: view.spaceDrag.curY },
      };
    }
    return base;
  })();

  const isMac = (w.platform || "linux") === "macos";
  const compactHud = vpW < 700;
  const zoomPct = Math.round(zoom * 100);
  const accent = t.accent || "#e8aa4c";

  const segDiv = () =>
    div()
      .flex_none()
      .w(1)
      .h(16)
      .bg(withAlpha(t.border || "#21304a", "CC"));

  const hudItem = (id, label, tip, onClick, opts = {}) =>
    h_flex()
      .id(id)
      .flex_none()
      .h_full()
      .px(opts.px ?? 8)
      .items_center()
      .justify_center()
      .bg(opts.bg || CLEAR)
      .font_family(MONO)
      .text_size(opts.size ?? 10.5)
      .line_height("14px")
      .when(Boolean(opts.bold), (el) => el.font_bold())
      .text_color(opts.color || t.muted || "#8f9bb3")
      .cursor_pointer()
      .hover((st) =>
        st
          .bg(opts.hoverBg || withAlpha(t.hover || "#1c2b47", "EE"))
          .text_color(opts.hoverColor || t.foreground || "#ebe6dc")
      )
      .tooltip(tip)
      .on_mouse_down("left", stopProp)
      .on_click((e, c) => {
        c.stop_propagation();
        onClick(e, c);
      })
      .child(label);

  return div()
    .id("orrery-universe")
    .relative()
    .size_full()
    .overflow_hidden()
    .bg(t.canvas || "#050810")
    .when(Boolean(view.canvasFocus), (el) => el.track_focus(view.canvasFocus))
    .on_key_down((e, c) => {
      if ((isDraggingAny || view._camAnimTimer) && (e?.key === "escape" || e?.keystroke === "escape")) {
        c.stop_propagation();
        cancelCameraAnim(view);
        if (isDraggingAny) cancelActiveDrag(view, c);
        return;
      }
      if ((view.zoom || 1.0) < LIVE_ZOOM_MIN && activeZoomTerm) {
        if (sendZoomTermKey(view, activeZoomTerm, e, c)) {
          c.stop_propagation();
        }
      }
    })
    .on_mouse_move((e, c) => handlePointerMove(e, c))
    .on_mouse_up("left", (e, c) => handlePointerUp(e, c))
    .on_size_change((sz, sizeCx) => {
      if (!sz || sz.width < 120 || sz.height < 120) return;
      const uz = getUiZoom();
      view._rawVpW = sz.width;
      view._rawVpH = sz.height;
      view._lastUiZoom = uz;
      const layW = Math.max(480, Math.round(sz.width / uz));
      const layH = Math.max(320, Math.round(sz.height / uz));
      const changed =
        !view._measured ||
        Math.abs(layW - (view.vpW || 0)) >= 2 ||
        Math.abs(layH - (view.vpH || 0)) >= 2;
      view.vpW = layW;
      view.vpH = layH;
      view._measured = true;
      setViewportDims(layW, layH);

      if (!view._didReconcile && !isFocusMode() && layW >= 300 && layH >= 200) {
        view._didReconcile = true;
        reconcileWindowsToViewport(layW, layH);
        const clamped = clampCameraToBounds(view.camX || 0, view.camY || 0, view.zoom || 1.0, layW, layH);
        view.camX = clamped.camX;
        view.camY = clamped.camY;
        view.zoom = clamped.zoom;
        reconcileOverlaysOnMount(layW, layH, clamped);
      } else if (changed && !isFocusMode()) {
        reconcileWindowsToViewport(layW, layH);
        const clamped = clampCameraToBounds(view.camX || 0, view.camY || 0, view.zoom || 1.0, layW, layH, {
          snapToOne: false,
        });
        view.camX = clamped.camX;
        view.camY = clamped.camY;
        view.zoom = clamped.zoom;
        ensureMenuButtonOnTop(layW, layH);
        scheduleCameraSync(view, sizeCx, 100);
      }

      if (
        !view._didAutoOpen &&
        !view._userMinimized &&
        !isFocusMode() &&
        layW >= 300 &&
        layH >= 200
      ) {
        view._didAutoOpen = true;
        if (sizeCx?.timer?.after) {
          view._autoOpenTimer = sizeCx.timer.after(180, (asyncCx) => {
            view._autoOpenTimer = null;
            if (isFocusMode() || view._userMinimized || view._closed) return;
            const liveOpen = pruneOpenWindows();
            if (Object.keys(liveOpen).length > 0) {
              ensureMenuButtonOnTop(view.vpW || layW, view.vpH || layH);
              return;
            }
            const addr = findDefaultTerminal();
            if (!addr) {
              ensureMenuButtonOnTop(view.vpW || layW, view.vpH || layH);
              return;
            }
            const curW = Math.max(480, view.vpW || layW);
            const curH = Math.max(320, view.vpH || layH);
            openTerminalWindow(addr, { vpW: curW, vpH: curH });
            asyncCx.notify();
          });
        }
      }

      if (changed) {
        sizeCx.notify();
      }
    })
    // Full-bleed infinite spatial cosmos canvas
    .child(
      div()
        .id("orrery-cosmos-stage")
        .absolute()
        .top(0)
        .left(0)
        .right(0)
        .bottom(0)
        .overflow_hidden()
        .child(
          renderCosmos({
            vpW,
            vpH,
            camX,
            camY,
            zoom,
            isPanning,
            draggingNoteId,
            draggingSpaceId,
            draggingWinKey,
            worldWindows,
            notes: cosmosNotes,
            spaces: allSpaces,
            spacePositions: liveSpacePositions,
            machinesList: remoteMachines,
            agents: allAgents.map((ag) => ({ ...ag, _callsign: agentName(ag, { allSpaces }) })),
            subAgents: allSubAgents,
            activeSpaceId: activeSpace?.id || null,
            focusedTerminal,
            openWindowAddrs,
            gitBySpace,
            anomalies: view.director?.getState?.() || null,
            theme: t,
            platform: w.platform || "linux",
            handlers: cosmosHandlers,
          })
        )
    )
    // Unified Architectural Bottom-Right Spatial Instrument Bar
    .child(
      h_flex()
        .id("orrery-corner-hud")
        .absolute()
        .right(12)
        .bottom(12)
        .h(32)
        .items_center()
        .bg(withAlpha(t.chrome || "#0c1220", "EB"))
        .border_1()
        .border_color(
          blockedCount > 0
            ? withAlpha(t.blocked || "#f06850", "99")
            : isMoved
              ? withAlpha(t.done || "#5ad6ba", "77")
              : withAlpha(t.border || "#21304a", "DD")
        )
        .when(blockedCount > 0, (bEl) =>
          bEl
            .child(
              h_flex()
                .id("orrery-hud-blocked")
                .flex_none()
                .h_full()
                .px(9)
                .items_center()
                .bg(withAlpha(t.blocked || "#f06850", "24"))
                .font_family(MONO)
                .text_size(10.5)
                .line_height("14px")
                .font_bold()
                .text_color(t.blocked || "#f06850")
                .cursor_pointer()
                .hover((st) => st.bg(withAlpha(t.blocked || "#f06850", "40")))
                .tooltip("Blocked agent needs input — click to jump")
                .loop("opacity", { from: 0.45, to: 1.0, period: 750 })
                .on_mouse_down("left", stopProp)
                .on_click((_e, c) => {
                  dismissPopups();
                  focusNextBlocked(view);
                  c.notify();
                })
                .child(`! ${blockedCount}`)
            )
            .child(segDiv())
        )
        .child(
          hudItem(
            "orrery-hud-overview",
            isOverview ? "100%" : "overview",
            isOverview
              ? `Return to 100% live workspace (${isMac ? "Cmd+Shift+Z" : "Alt+Z"})`
              : `Fit entire cosmos & windows in view (${isMac ? "Cmd+Shift+Z" : "Alt+Z"})`,
            (_e, c) => {
              dismissPopups();
              toggleOverview(view, c);
            },
            {
              px: 8,
              color: isOverview ? t.done || "#5ad6ba" : t.muted || "#8f9bb3",
              bold: isOverview,
            }
          )
        )
        .child(segDiv())
        .child(
          hudItem(
            "orrery-hud-zoom-out",
            "−",
            `Zoom out (${isMac ? "Cmd/Ctrl/Opt+Scroll or Cmd+Shift+-" : "Ctrl+Scroll, pinch, or Alt+-"})`,
            (_e, c) => {
              dismissPopups();
              applyCameraZoomAt(view, -96, Math.round(vpW / 2), Math.round(vpH / 2), c, 0, {
                forceMode: "zoom",
              });
            },
            {
              px: 7,
              color: zoom <= MIN_ZOOM + 0.005 ? t.dim || "#54627d" : t.muted || "#8f9bb3",
            }
          )
        )
        .child(
          hudItem(
            "orrery-hud-zoom-reset",
            `${zoomPct}%`,
            isMoved
              ? `Reset view to 100% home (${isMac ? "Cmd+Shift+0" : "Alt+0"} or double-click space)`
              : "2-finger scroll: pan · pinch or Ctrl/Cmd/Alt+scroll: zoom",
            (_e, c) => {
              dismissPopups();
              if (isMoved) {
                resetCameraHome(view, c);
              } else {
                toggleOverview(view, c);
              }
            },
            {
              px: 6,
              color: isMoved ? t.done || "#5ad6ba" : t.foreground || "#ebe6dc",
            }
          )
        )
        .child(
          hudItem(
            "orrery-hud-zoom-in",
            "+",
            `Zoom in (${isMac ? "Cmd/Ctrl/Opt+Scroll or Cmd+Shift+=" : "Ctrl+Scroll, pinch, or Alt+="})`,
            (_e, c) => {
              dismissPopups();
              applyCameraZoomAt(view, 96, Math.round(vpW / 2), Math.round(vpH / 2), c, 0, {
                forceMode: "zoom",
              });
            },
            {
              px: 7,
              color: zoom >= LIVE_ZOOM_MIN ? t.dim || "#54627d" : t.muted || "#8f9bb3",
            }
          )
        )
        .when(visibleWinCount >= 2, (tEl) =>
          tEl
            .child(segDiv())
            .child(
              hudItem(
                "orrery-hud-tile",
                "tile",
                `Tile open windows cleanly side-by-side (${isMac ? "Cmd+Shift+T / Opt+T" : "Alt+T"})`,
                (_e, c) => {
                  dismissPopups();
                  cancelCameraAnim(view);
                  cancelSettleTimer(view);
                  tileAllOpenWindows(vpW, vpH);
                  c.notify();
                },
                { color: accent }
              )
            )
        )
        .when(remoteMachines.length > 0 && !compactHud, (mEl) =>
          mEl
            .child(segDiv())
            .child(
              hudItem(
                "orrery-hud-machines",
                `● ${connectedRemotes}/${remoteMachines.length} ssh`,
                remoteTooltip,
                (_e, c) => {
                  dismissPopups();
                  openToolWindow("fleet", vpW, vpH);
                  c.notify();
                },
                { color: remoteStatusColor }
              )
            )
        )
        .when(!compactHud, (cEl) =>
          cEl
            .child(segDiv())
            .child(
              div()
                .id("orrery-hud-clock")
                .flex_none()
                .px(8)
                .font_family(MONO)
                .text_size(10.5)
                .line_height("14px")
                .text_color(t.dim || "#54627d")
                .whitespace_nowrap()
                .child(clockStr)
            )
        )
        .when(Boolean(w.buttons), (wEl) =>
          wEl
            .child(segDiv())
            .child(hudItem("orrery-win-min", "─", "Minimize app window", () => run("window.minimize"), { px: 8 }))
            .child(
              hudItem(
                "orrery-win-max",
                w.maximized ? "❐" : "□",
                w.maximized ? "Restore app window" : "Maximize app window",
                () => run("window.maximize"),
                { px: 8 }
              )
            )
            .child(
              hudItem("orrery-win-close", "×", "Close app window", () => run("window.close"), {
                px: 9,
                size: 13,
                hoverBg: CLOSE_RED,
                hoverColor: "#ffffff",
              })
            )
        )
    )
    // Bulletproof Full-Screen Drag Capture Shield ABOVE cosmos during pan, note drag, or world-card drag
    .when(isDraggingAny, (el) =>
      el.child(
        div()
          .id("orrery-drag-shield")
          .absolute()
          .top(0)
          .left(0)
          .right(0)
          .bottom(0)
          .bg(CLEAR)
          .cursor_grabbing()
          .on_scroll_wheel((_e, c) => c.stop_propagation())
          .on_mouse_move((e, c) => handlePointerMove(e, c))
          .on_mouse_up("left", (e, c) => {
            c.stop_propagation();
            handlePointerUp(e, c);
          })
          .on_mouse_down("left", (e, c) => {
            c.stop_propagation();
            handlePointerUp(e, c);
          })
          .on_mouse_down("right", (_e, c) => {
            c.stop_propagation();
            cancelActiveDrag(view, c);
          })
      )
    );
}
