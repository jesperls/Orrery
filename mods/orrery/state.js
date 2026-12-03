// Shared state, live layout-derived mode queries, floating live terminal & desktop
// app window manager, true automatic tiling engine, Show Desktop stash, urgency
// ordering, sub-agent grouping, git polling, and helpers for the Orrery Desktop Environment.
//
// Mode (`isFocusMode`) and `side-drawer` visibility are derived 100% live from
// `layout()` and NEVER persisted in `shared()`.

import {
  agents,
  closeOverlay,
  exec,
  focused,
  hc,
  knownAgents,
  layout,
  machines,
  openOverlay,
  panes,
  run,
  setAgentOrder,
  setShared,
  settings,
  shared,
  spaces,
  terminals,
  theme,
  window as win,
} from "herdr";

export const MONO = "JetBrains Mono";
export const CLEAR = "#00000000";

export const GIT_KEY = "orrery.git";
export const MACHINES_KEY = "orrery.machines";
export const OPEN_WINS_KEY = "orrery.openWins";
export const OPEN_TOOLS_KEY = "orrery.openTools";
export const OPEN_NOTES_KEY = "orrery.openNotes";
export const VP_KEY = "orrery.vp";
export const DESKTOP_STASH_KEY = "orrery.desktopStash";
export const NOTES_KEY = "orrery.notes";
export const NOTES_LIST_KEY = "orrery.notesList";
export const MENU_BTN_KEY = "orrery.menuBtn";
export const LAUNCHER_POPUP_KEY = "orrery.launcherPopup";
export const CTX_POPUP_KEY = "orrery.ctxPopup";
export const PENDING_ACTION_KEY = "orrery.pendingAction";
export const CAM_RESET_KEY = "orrery.camReset";
export const CAM_KEY = "orrery.cam";
export const SPACE_POS_KEY = "orrery.spacePos";
export const AGENT_NAMES_KEY = "orrery.agentNames";
export const LAST_AGENT_KEY = "orrery.lastAgent";
export const WIN_Z_SEQ_KEY = "orrery.winZSeq";
export const LAST_Z_TERM_KEY = "orrery.lastZTerm";

export const MIN_ZOOM = 0.30;
export const MAX_ZOOM = 1.0;
export const LIVE_ZOOM_MIN = 0.995; // Native Herdr overlays mount ONLY at 100% so zoomed terminals NEVER SIGWINCH or jump font size!

export const EDGE_PX = 5;
export const BOTTOM_SAFE_PX = 54;

export const TOOL_META = {
  files: { id: "files", title: "Files", short: "Files", glyph: "F" },
  changes: { id: "changes", title: "Git Changes", short: "Changes", glyph: "G" },
  fleet: { id: "fleet", title: "Fleet Monitor", short: "Fleet", glyph: "M" },
};

export const TOOL_ORDER = ["files", "changes", "fleet"];

const DEFAULT_GIT = {
  spaceId: "",
  branch: "",
  dirtyCount: 0,
  commitSha: "",
  commitSubject: "",
  cwd: "",
  updatedAt: 0,
};

let localViewport = { w: 1600, h: 1000 };
let localWinGen = Date.now() * 1000;
let gitPollSeq = 0;
let machinesPollSeq = 0;

function nextWinGen() {
  localWinGen += 1;
  return localWinGen;
}

// In-memory timestamp tracker so every running agent shows elapsed time cleanly.
const agentSeenAt = new Map();
const agentStatusSig = new Map();

// --- Theme & Color Helpers ---

export function withAlpha(hex, aa) {
  if (typeof hex !== "string" || !hex.startsWith("#") || hex.length < 7) {
    return CLEAR;
  }
  return `${hex.slice(0, 7)}${aa}`;
}

export function statusColor(status, t) {
  if (status === "blocked") return t.blocked || "#f06449";
  if (status === "done") return t.done || "#5fd4b8";
  if (status === "working") return t.working || "#e8a849";
  return t.idle || t.dim || "#6f788c";
}

export function statusGlyph(status) {
  if (status === "blocked") return "!";
  if (status === "working") return "*";
  if (status === "done") return "o";
  return "·";
}

// --- Herdr App-Zoom Coordinate Normalization (`layoutPx = windowPx / settings().zoom`) ---
// Herdr scales GPUI element lengths (`div().left/top/w/h`) and `openOverlay({ width, height })`
// by `settings().zoom`, whereas `on_size_change`, `e.position`, `e.bounds`, `e.local_position`,
// and `openOverlay({ at: { x, y } })` are in unscaled window logical px.
// Orrery stores ALL state (`vpW/vpH`, `camX/camY`, `wx/wy`, `x/y`, `width/height`) in canonical
// layout px so canvas cards, wireframes, tiling, and native overlays align 1:1 at ANY app zoom!

export function getUiZoom() {
  const z = Number(settings?.()?.zoom);
  return Number.isFinite(z) && z > 0.2 ? z : 1.0;
}

export function windowToLayout(v) {
  return (typeof v === "number" && Number.isFinite(v) ? v : 0) / getUiZoom();
}

export function layoutToWindowAt(x, y) {
  const uz = getUiZoom();
  return {
    x: Math.round((typeof x === "number" && Number.isFinite(x) ? x : 0) * uz),
    y: Math.round((typeof y === "number" && Number.isFinite(y) ? y : 0) * uz),
  };
}

// --- Viewport Tracking (canonical layout px) ---

export function setViewportDims(w, h) {
  const rw = Math.max(480, Math.round(w || 0));
  const rh = Math.max(320, Math.round(h || 0));
  localViewport = { w: rw, h: rh };
  const prev = shared(VP_KEY);
  if (
    !prev ||
    typeof prev !== "object" ||
    Math.abs((prev.w || 0) - rw) >= 1 ||
    Math.abs((prev.h || 0) - rh) >= 1
  ) {
    setShared(VP_KEY, { w: rw, h: rh });
  }
}

export function getViewportDims() {
  const raw = shared(VP_KEY);
  if (raw && typeof raw === "object" && raw.w >= 480 && raw.h >= 320) {
    return { w: raw.w, h: raw.h };
  }
  return { ...localViewport };
}

// --- Always-On-Top Bottom-Left Command Dock (`≡ | +`) & `kind: "popup"` Overlays ---

const MENU_BTN_W = 68;
const MENU_BTN_H = 32;
const MENU_BTN_INSET = 12;

function readMenuBtnState() {
  const raw = shared(MENU_BTN_KEY);
  if (raw && typeof raw === "object") {
    return {
      overlayId: typeof raw.overlayId === "string" ? raw.overlayId : "",
      y: typeof raw.y === "number" ? raw.y : -1,
    };
  }
  return { overlayId: "", y: -1 };
}

export function hasMenuButton() {
  return Boolean(readMenuBtnState().overlayId);
}

export function closeMenuButton() {
  const cur = readMenuBtnState();
  if (cur.overlayId) {
    try {
      closeOverlay(cur.overlayId);
    } catch (_err) {
      // Ignore already-closed overlay
    }
  }
  if (cur.overlayId || cur.y !== -1) {
    setShared(MENU_BTN_KEY, { overlayId: "", y: -1 });
  }
}

export function clearMenuButtonIfMatch(overlayId) {
  if (!overlayId) return;
  const cur = readMenuBtnState();
  if (cur.overlayId === overlayId) {
    setShared(MENU_BTN_KEY, { overlayId: "", y: -1 });
  }
}

export function ensureMenuButtonOnTop(vpW, vpH, opts = {}) {
  if (isFocusMode()) {
    closeMenuButton();
    return null;
  }
  const vp = getViewportDims();
  const h = Math.max(320, Math.round(vpH || vp.h || 1000));
  const targetY = Math.max(8, h - MENU_BTN_H - MENU_BTN_INSET);

  const prev = readMenuBtnState();
  // Avoid needless destroy/recreate (and alert-dot loop reset) when already mounted at targetY unless forced
  if (opts.onlyIfMoved && prev.overlayId && Math.abs((prev.y ?? -1) - targetY) <= 1) {
    return prev.overlayId;
  }
  if (prev.overlayId) {
    try {
      closeOverlay(prev.overlayId);
    } catch (_err) {
      // Ignore already-closed overlay
    }
  }

  const overlayId = openOverlay({
    kind: "window",
    frame: "none",
    keep: false,
    width: MENU_BTN_W,
    height: MENU_BTN_H,
    at: layoutToWindowAt(MENU_BTN_INSET, targetY),
    mod: "orrery",
    props: { role: "menubtn" },
  });

  if (overlayId) {
    setShared(MENU_BTN_KEY, { overlayId, y: targetY });
  } else if (prev.overlayId) {
    setShared(MENU_BTN_KEY, { overlayId: "", y: -1 });
  }
  return overlayId || null;
}

function readLauncherState() {
  const raw = shared(LAUNCHER_POPUP_KEY);
  if (raw && typeof raw === "object") {
    return {
      overlayId: typeof raw.overlayId === "string" ? raw.overlayId : "",
      closedAt: typeof raw.closedAt === "number" ? raw.closedAt : 0,
    };
  }
  if (typeof raw === "string") {
    return { overlayId: raw, closedAt: 0 };
  }
  return { overlayId: "", closedAt: 0 };
}

export function isLauncherOpen() {
  return Boolean(readLauncherState().overlayId);
}

export function closeLauncherPopup(recordDismiss = false) {
  const cur = readLauncherState();
  if (cur.overlayId) {
    try {
      closeOverlay(cur.overlayId);
    } catch (_err) {
      // Ignore already-closed overlay
    }
  }
  if (cur.overlayId || recordDismiss) {
    setShared(LAUNCHER_POPUP_KEY, {
      overlayId: "",
      closedAt: recordDismiss ? Date.now() : 0,
    });
  }
}

export function clearLauncherPopupIfMatch(overlayId) {
  if (!overlayId) return;
  const cur = readLauncherState();
  if (cur.overlayId === overlayId) {
    setShared(LAUNCHER_POPUP_KEY, { overlayId: "", closedAt: Date.now() });
  }
}

export function toggleLauncherPopup(vpW, vpH, opts = {}) {
  if (isFocusMode()) {
    closeLauncherPopup(false);
    return false;
  }
  const cur = readLauncherState();
  if (cur.overlayId) {
    closeLauncherPopup(false);
    return false;
  }
  // Guard against native click-outside dismiss immediately followed by button on_click
  if (opts.fromClick && cur.closedAt > 0 && Date.now() - cur.closedAt < 240) {
    setShared(LAUNCHER_POPUP_KEY, { overlayId: "", closedAt: 0 });
    return false;
  }

  closeContextPopup();

  const vp = getViewportDims();
  const w = Math.max(360, Math.round(vpW || vp.w || 1600));
  const h = Math.max(260, Math.round(vpH || vp.h || 1000));
  const topM = getTopSafeMargin();
  const popupW = Math.min(316, Math.max(240, w - 24));
  // Estimate content height cleanly so launcher never leaves an awkward empty void or clips off-screen
  const openWinCnt =
    Object.keys(readOpenWins()).length +
    Object.values(readOpenTools()).filter((r) => r && !r.minimized).length +
    Object.values(readOpenNotes()).filter((r) => r && !r.minimized).length;
  const spCnt = (spaces() || []).length;
  const estH = 310 + Math.min(5, openWinCnt) * 28 + (openWinCnt > 0 ? 30 : 0) + Math.min(6, spCnt) * 28;
  const maxPopupH = Math.max(200, h - topM - 60);
  const popupH = Math.min(Math.max(320, estH), Math.min(540, maxPopupH));
  const atX = 12;
  const atY = Math.max(topM, h - popupH - 52);

  const overlayId = openOverlay({
    kind: "popup",
    frame: "none",
    width: popupW,
    height: popupH,
    at: layoutToWindowAt(atX, atY),
    mod: "orrery",
    props: { role: "launcher" },
  });

  if (overlayId) {
    setShared(LAUNCHER_POPUP_KEY, { overlayId, closedAt: 0 });
    return true;
  }
  return false;
}

export function closeContextPopup() {
  const prevId = shared(CTX_POPUP_KEY);
  if (typeof prevId === "string" && prevId) {
    try {
      closeOverlay(prevId);
    } catch (_err) {
      // Ignore already-closed overlay
    }
    setShared(CTX_POPUP_KEY, "");
  }
}

export function clearContextPopupIfMatch(overlayId) {
  if (!overlayId) return;
  if (shared(CTX_POPUP_KEY) === overlayId) {
    setShared(CTX_POPUP_KEY, "");
  }
}

export function openContextPopup(spec = {}) {
  closeLauncherPopup(false);
  closeContextPopup();

  const vp = getViewportDims();
  const vpW = Math.max(480, Math.round(spec.vpW || vp.w || 1600));
  const vpH = Math.max(320, Math.round(spec.vpH || vp.h || 1000));
  const kind = spec.kind || "desktop";
  const barH = 8;

  let width = 240;
  let estH = 320;

  if (kind === "space") {
    width = 276;
    const sp = (spaces() || []).find((s) => s.id === spec.spaceId);
    const tabCount = Math.min(6, (sp?.tabs || []).length);
    const hasClose = (spaces() || []).length > 1;
    estH = Math.min(vpH - barH - 20, 290 + tabCount * 28 + (hasClose ? 40 : 0));
  } else if (kind === "machine") {
    width = 272;
    estH = Math.min(vpH - barH - 20, 276);
  } else if (kind === "new-space") {
    width = 274;
    const remoteCount = readMachinesList().filter((m) => !m.isLocal).length;
    estH = Math.min(vpH - 24, 174 + remoteCount * 30);
  } else if (kind === "note") {
    width = 196;
    estH = 112;
  } else if (kind === "agent") {
    width = 236;
    estH = 264;
  } else if (kind === "taskbar") {
    width = 224;
    estH = spec.targetKind === "terminal" ? 312 : spec.targetKind === "note" ? 182 : 146;
  } else {
    width = 258;
    const isMoved = Boolean(
      (spec.camX || 0) !== 0 || (spec.camY || 0) !== 0 || (spec.zoom && Math.abs(spec.zoom - 1) > 0.01)
    );
    estH = Math.min(vpH - 24, isMoved ? 454 : 422);
  }

  width = Math.min(width, Math.max(180, vpW - 16));
  estH = Math.min(estH, Math.max(96, vpH - 20));

  const hasCoords =
    typeof spec.x === "number" &&
    Number.isFinite(spec.x) &&
    typeof spec.y === "number" &&
    Number.isFinite(spec.y);
  const topM = getTopSafeMargin();
  const rawX = Math.round(hasCoords ? spec.x : vpW / 2);
  const rawY = Math.round(hasCoords ? spec.y : vpH / 2);

  const clampedX = Math.max(8, Math.min(Math.max(8, vpW - width - 8), rawX));
  const clampedY = Math.max(topM, Math.min(Math.max(topM, vpH - barH - estH - 8), rawY));

  // Use exact clamped window coordinates from e.position whenever available; otherwise omit `at`
  // so Herdr uses its default pointer anchor (matching shipped mods).
  const overlaySpec = {
    kind: "popup",
    frame: "none",
    width,
    height: estH,
    ...(hasCoords ? { at: layoutToWindowAt(clampedX, clampedY) } : {}),
    mod: "orrery",
    props: {
      role: "ctxmenu",
      kind,
      spaceId: spec.spaceId || "",
      machineName: spec.machineName || "",
      noteId: spec.noteId || "",
      targetKind: spec.targetKind || "",
      targetId: spec.targetId || "",
      clickX: hasCoords ? rawX : clampedX,
      clickY: hasCoords ? rawY : clampedY,
      camX: typeof spec.camX === "number" ? Math.round(spec.camX) : 0,
      camY: typeof spec.camY === "number" ? Math.round(spec.camY) : 0,
      zoom: typeof spec.zoom === "number" ? spec.zoom : 1,
    },
  };
  const overlayId = openOverlay(overlaySpec);

  if (overlayId) {
    setShared(CTX_POPUP_KEY, overlayId);
  }
  return overlayId || null;
}

// --- Cross-Overlay Cosmos Action Queue (coalesces rapid wheel ticks, survives popup dismissal!) ---

export function dispatchCosmosAction(action) {
  if (!action || typeof action !== "object" || !action.type) return;
  const now = Date.now();
  const prev = shared(PENDING_ACTION_KEY);
  const queue = Array.isArray(prev)
    ? prev.filter((item) => item && item.type && now - (item.ts || 0) < 5000)
    : prev && typeof prev === "object" && prev.type && now - (prev.ts || 0) < 5000
      ? [prev]
      : [];

  // Coalesce consecutive world-pinch ticks so rapid gestures never drop deltas
  const last = queue[queue.length - 1];
  if (action.type === "world-pinch" && last && last.type === "world-pinch") {
    queue[queue.length - 1] = {
      ...action,
      delta: (last.delta || 0) + (action.delta || 0),
      id: nextWinGen(),
      ts: now,
    };
  } else {
    queue.push({ ...action, id: nextWinGen(), ts: now });
  }
  setShared(PENDING_ACTION_KEY, queue.slice(-16));
  run("orrery.run-action");
}

export function attachPinch(el, handler) {
  if (el && typeof el.on_pinch === "function") {
    return el.on_pinch(handler);
  }
  return el;
}

export function forwardWorldPinch(e, c) {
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
  if (Math.abs(delta) < 0.0005 && phase !== "ended" && phase !== "cancelled") return;
  c?.stop_propagation?.();
  dispatchCosmosAction({
    type: "world-pinch",
    delta,
    phase,
    x: typeof e?.position?.x === "number" ? windowToLayout(e.position.x) : undefined,
    y: typeof e?.position?.y === "number" ? windowToLayout(e.position.y) : undefined,
  });
}

export function drainPendingCosmosActions() {
  const raw = shared(PENDING_ACTION_KEY);
  const now = Date.now();
  const list = Array.isArray(raw)
    ? raw.filter((item) => item && item.type && now - (item.ts || 0) < 5000)
    : raw && typeof raw === "object" && raw.type && now - (raw.ts || 0) < 5000
      ? [raw]
      : [];
  if (raw !== null && raw !== undefined) {
    setShared(PENDING_ACTION_KEY, null);
  }
  return list;
}

export function requestResetView() {
  dispatchCosmosAction({ type: "reset-view" });
  const cur = shared(CAM_RESET_KEY);
  const next = (typeof cur === "number" && Number.isFinite(cur) ? cur : 0) + 1;
  setShared(CAM_RESET_KEY, next);
  return next;
}

export function readCamResetSeq() {
  const cur = shared(CAM_RESET_KEY);
  return typeof cur === "number" && Number.isFinite(cur) ? cur : 0;
}

export function clampZoom(z, snapToOne = true) {
  if (typeof z !== "number" || !Number.isFinite(z)) return 1.0;
  const clamped = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, z));
  if (snapToOne && Math.abs(clamped - 1.0) < 0.015) return 1.0;
  return Math.round(clamped * 10000) / 10000;
}

export function getTopSafeMargin() {
  const w = win?.();
  if (w?.platform === "macos" && w?.titlebar === "none" && !w?.fullscreen) {
    return Math.max(24, Math.round(36 / getUiZoom()));
  }
  return 10;
}

export function getBottomSafeMargin() {
  return BOTTOM_SAFE_PX;
}

// Vast unified world-space cosmic bounds centered around home `[0..vpW, 0..vpH]`.
// Always generously larger than `vp / MIN_ZOOM` in every direction so zooming out to 30%
// never exposes past the bounds and panning far away + zooming back in never clips.
export function getWorldBounds(vpW, vpH) {
  const w = Math.max(640, Math.round(vpW || getViewportDims().w || 1600));
  const h = Math.max(420, Math.round(vpH || getViewportDims().h || 1000));
  const halfSpanX = Math.round(Math.max(w * 2.8, (w / MIN_ZOOM) * 0.85));
  const halfSpanY = Math.round(Math.max(h * 2.8, (h / MIN_ZOOM) * 0.85));
  const cx = w * 0.5;
  const cy = h * 0.5;
  return {
    minX: Math.round(cx - halfSpanX),
    maxX: Math.round(cx + halfSpanX),
    minY: Math.round(cy - halfSpanY),
    maxY: Math.round(cy + halfSpanY),
  };
}

// Clamp camera `(camX, camY, zoom)` strictly in world coordinates so the visible
// viewport `[-camX/z .. (vpW-camX)/z]` ALWAYS remains inside `getWorldBounds(vpW, vpH)`.
export function clampCameraToBounds(camX, camY, zoom, vpW, vpH, opts = {}) {
  const w = Math.max(480, vpW || getViewportDims().w || 1600);
  const h = Math.max(320, vpH || getViewportDims().h || 1000);
  const z = clampZoom(zoom, opts.snapToOne !== false);
  const b = getWorldBounds(w, h);
  const minCamX = w - b.maxX * z;
  const maxCamX = -b.minX * z;
  const minCamY = h - b.maxY * z;
  const maxCamY = -b.minY * z;
  const cx = Number.isFinite(camX) ? camX : 0;
  const cy = Number.isFinite(camY) ? camY : 0;
  return {
    camX:
      minCamX > maxCamX
        ? Math.round((minCamX + maxCamX) / 2)
        : Math.round(Math.max(minCamX, Math.min(maxCamX, cx))),
    camY:
      minCamY > maxCamY
        ? Math.round((minCamY + maxCamY) / 2)
        : Math.round(Math.max(minCamY, Math.min(maxCamY, cy))),
    zoom: z,
  };
}

export function readCamera() {
  const raw = shared(CAM_KEY);
  if (raw && typeof raw === "object") {
    return {
      camX: typeof raw.camX === "number" && Number.isFinite(raw.camX) ? Math.round(raw.camX) : 0,
      camY: typeof raw.camY === "number" && Number.isFinite(raw.camY) ? Math.round(raw.camY) : 0,
      zoom: clampZoom(typeof raw.zoom === "number" ? raw.zoom : 1.0),
      seq: typeof raw.seq === "number" && Number.isFinite(raw.seq) ? raw.seq : 0,
    };
  }
  return { camX: 0, camY: 0, zoom: 1.0, seq: 0 };
}

export function writeCamera(camX, camY, zoom = 1.0, opts = {}) {
  const prev = readCamera();
  const nextSeq = opts?.external ? (prev.seq || 0) + 1 : prev.seq || 0;
  const next = {
    camX: Math.round(Number.isFinite(camX) ? camX : 0),
    camY: Math.round(Number.isFinite(camY) ? camY : 0),
    zoom: clampZoom(zoom),
    seq: nextSeq,
  };
  if (
    prev.camX !== next.camX ||
    prev.camY !== next.camY ||
    Math.abs(prev.zoom - next.zoom) > 0.001 ||
    prev.seq !== next.seq
  ) {
    setShared(CAM_KEY, next);
  }
  return next;
}

export function worldToScreen(wx, wy, cam = null) {
  const c = cam || readCamera();
  const z = c.zoom || 1.0;
  return {
    x: Math.round((wx || 0) * z + (c.camX || 0)),
    y: Math.round((wy || 0) * z + (c.camY || 0)),
  };
}

export function screenToWorld(sx, sy, cam = null) {
  const c = cam || readCamera();
  const z = c.zoom || 1.0;
  return {
    x: Math.round(((sx || 0) - (c.camX || 0)) / z),
    y: Math.round(((sy || 0) - (c.camY || 0)) / z),
  };
}

// --- Custom World Coordinates for Spaces (`orrery.spacePos`) ---

export function readSpacePositions() {
  const raw = shared(SPACE_POS_KEY);
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out = {};
  for (const [id, val] of Object.entries(raw)) {
    if (
      id &&
      val &&
      typeof val === "object" &&
      typeof val.x === "number" &&
      Number.isFinite(val.x) &&
      typeof val.y === "number" &&
      Number.isFinite(val.y)
    ) {
      out[id] = { x: Math.round(val.x), y: Math.round(val.y) };
    }
  }
  return out;
}

export function setSpaceWorldPos(spaceId, wx, wy) {
  if (!spaceId) return;
  const cur = readSpacePositions();
  cur[spaceId] = {
    x: Math.round(Number.isFinite(wx) ? wx : 320),
    y: Math.round(Number.isFinite(wy) ? wy : 320),
  };
  setShared(SPACE_POS_KEY, cur);
}

export function clearSpaceWorldPos(spaceId) {
  if (!spaceId) return;
  const cur = readSpacePositions();
  if (spaceId in cur) {
    delete cur[spaceId];
    setShared(SPACE_POS_KEY, cur);
  }
}

export function readNotes() {
  const raw = shared(NOTES_KEY);
  return typeof raw === "string" ? raw : "";
}

export function writeNotes(text) {
  setShared(NOTES_KEY, typeof text === "string" ? text : "");
}

// --- Physical Floating Scratchpad Note Objects (`orrery.notesList`) ---

function normalizeNoteItem(item, idx = 0) {
  if (!item || typeof item !== "object") return null;
  const id = typeof item.id === "string" && item.id.trim() ? item.id.trim() : `note-${idx + 1}`;
  return {
    id,
    text: typeof item.text === "string" ? item.text : "",
    x: typeof item.x === "number" && Number.isFinite(item.x) ? Math.round(item.x) : 260,
    y: typeof item.y === "number" && Number.isFinite(item.y) ? Math.round(item.y) : 240,
    updatedAt:
      typeof item.updatedAt === "number" && Number.isFinite(item.updatedAt)
        ? item.updatedAt
        : Date.now(),
  };
}

export function noteTitle(noteOrText, fallback = "Untitled Note") {
  const raw =
    typeof noteOrText === "string"
      ? noteOrText
      : noteOrText && typeof noteOrText.text === "string"
        ? noteOrText.text
        : "";
  const lines = raw.split(/\r?\n/);
  for (const line of lines) {
    const cleaned = line.replace(/^\s*(?:#+|>|[-*+]\s+\[[ xX]\]|[-*+])\s*/, "").trim();
    if (cleaned) {
      return cleaned.length > 26 ? `${cleaned.slice(0, 25)}~` : cleaned;
    }
  }
  return fallback;
}

export function readNotesList() {
  const raw = shared(NOTES_LIST_KEY);
  if (Array.isArray(raw)) {
    const out = [];
    const seen = new Set();
    for (let i = 0; i < raw.length; i++) {
      const n = normalizeNoteItem(raw[i], i);
      if (n && !seen.has(n.id)) {
        seen.add(n.id);
        out.push(n);
      }
    }
    return out;
  }

  // One-time clean auto-migration from legacy `shared("orrery.notes")` string
  const legacy = readNotes();
  if (legacy.trim().length > 0) {
    const migrated = [
      {
        id: "note-1",
        text: legacy,
        x: 260,
        y: 240,
        updatedAt: Date.now(),
      },
    ];
    setShared(NOTES_LIST_KEY, migrated);
    return migrated;
  }

  return [];
}

export function getNoteById(id) {
  if (!id) return null;
  return readNotesList().find((n) => n.id === id) || null;
}

export function createNoteObject({ x = 260, y = 240, text = "" } = {}) {
  const list = readNotesList();
  let maxNum = 0;
  for (const item of list) {
    const m = /^note-(\d+)$/.exec(item.id);
    if (m) maxNum = Math.max(maxNum, parseInt(m[1], 10) || 0);
  }
  const id = `note-${maxNum + 1}`;
  const note = {
    id,
    text: typeof text === "string" ? text : "",
    x: Math.round(Number.isFinite(x) ? x : 260),
    y: Math.round(Number.isFinite(y) ? y : 240),
    updatedAt: Date.now(),
  };
  setShared(NOTES_LIST_KEY, [...list, note]);
  return note;
}

export function updateNoteText(id, text) {
  if (!id) return null;
  const list = readNotesList();
  const str = typeof text === "string" ? text : "";
  let updated = null;
  const next = list.map((item) => {
    if (item.id !== id) return item;
    updated = { ...item, text: str, updatedAt: Date.now() };
    return updated;
  });
  if (updated) {
    setShared(NOTES_LIST_KEY, next);
  }
  return updated;
}

export function moveNoteObject(id, x, y) {
  if (!id) return null;
  const list = readNotesList();
  const b = getWorldBounds();
  const rx = Math.max(b.minX + 16, Math.min(b.maxX - 180, Math.round(Number.isFinite(x) ? x : 260)));
  const ry = Math.max(b.minY + 16, Math.min(b.maxY - 96, Math.round(Number.isFinite(y) ? y : 240)));
  let updated = null;
  const next = list.map((item) => {
    if (item.id !== id) return item;
    updated = { ...item, x: rx, y: ry, updatedAt: Date.now() };
    return updated;
  });
  if (updated) {
    setShared(NOTES_LIST_KEY, next);
  }
  return updated;
}

export function deleteNoteObject(id, overlayId = null) {
  if (!id) return false;
  closeNoteWindow(id, overlayId);
  const list = readNotesList();
  const next = list.filter((item) => item.id !== id);
  if (next.length !== list.length) {
    setShared(NOTES_LIST_KEY, next);
    return true;
  }
  return false;
}

// --- Git Shared Info ---

export function readGitInfo() {
  const raw = shared(GIT_KEY);
  if (!raw || typeof raw !== "object") return { ...DEFAULT_GIT };
  return { ...DEFAULT_GIT, ...raw };
}

export function buildGitBySpace(allSpaces, gitInfo) {
  const bySpace = {};
  const gi = gitInfo || readGitInfo();
  if (!gi || !gi.spaceId) return bySpace;
  const sp = (allSpaces || []).find((s) => s && s.id === gi.spaceId);
  if (!sp) return bySpace;
  bySpace[gi.spaceId] = {
    branch: gi.branch || sp.branch || "",
    dirtyCount: gi.dirtyCount || 0,
    commitSha: gi.commitSha || "",
    commitSubject: gi.commitSubject || "",
  };
  return bySpace;
}

// --- Live Layout Tree Inspection (Never Persisted) ---

export function findLayoutNode(node, targetId) {
  if (!node || typeof node !== "object") return null;
  if (node.id === targetId) return node;
  if (Array.isArray(node.children)) {
    for (const ch of node.children) {
      const found = findLayoutNode(ch, targetId);
      if (found) return found;
    }
  }
  return null;
}

export function isFocusMode() {
  const root = findLayoutNode(layout(), "root") || layout();
  return root?.active === "focus";
}

export function activeSideDrawer() {
  const node = findLayoutNode(layout(), "side-drawer");
  if (!node || node.hidden) return null;
  if (node.active === "side-changes") return "changes";
  if (node.active === "side-files") return "files";
  return null;
}

export function toggleSideDrawer(childId) {
  const node = findLayoutNode(layout(), "side-drawer");
  const hidden = Boolean(node?.hidden);
  const active = node?.active || "side-files";
  if (!hidden && active === childId) {
    run("layout.hide", { id: "side-drawer" });
  } else {
    run("layout.select", { stack: "side-drawer", child: childId });
    if (hidden) {
      run("layout.show", { id: "side-drawer" });
    }
  }
}

// --- Floating Terminal & Desktop App Window Manager (True World-Space Objects) ---

function clampWinScale(s) {
  if (typeof s !== "number" || !Number.isFinite(s)) return 1.0;
  const c = Math.max(0.55, Math.min(1.6, s));
  return Math.abs(c - 1.0) < 0.03 ? 1.0 : Math.round(c * 100) / 100;
}

function normalizeOpenWinEntry(val) {
  if (!val) return null;
  if (typeof val === "string") {
    return {
      overlayId: val,
      tileMode: "right",
      key: "",
      width: 900,
      height: 640,
      baseW: 900,
      baseH: 640,
      scale: 1.0,
      x: 40,
      y: 16,
      wx: 40,
      wy: 16,
      zOrder: 0,
      suspended: false,
    };
  }
  if (typeof val === "object" && (val.overlayId || val.suspended)) {
    const overlayId = typeof val.overlayId === "string" ? val.overlayId : "";
    const width = typeof val.width === "number" && val.width > 0 ? Math.round(val.width) : 900;
    const height = typeof val.height === "number" && val.height > 0 ? Math.round(val.height) : 640;
    const scale = clampWinScale(typeof val.scale === "number" ? val.scale : 1.0);
    const baseW =
      typeof val.baseW === "number" && val.baseW > 0 ? Math.round(val.baseW) : Math.round(width / scale);
    const baseH =
      typeof val.baseH === "number" && val.baseH > 0 ? Math.round(val.baseH) : Math.round(height / scale);
    const x = typeof val.x === "number" && Number.isFinite(val.x) ? Math.round(val.x) : 40;
    const y = typeof val.y === "number" && Number.isFinite(val.y) ? Math.round(val.y) : 16;
    const wx = typeof val.wx === "number" && Number.isFinite(val.wx) ? Math.round(val.wx) : x;
    const wy = typeof val.wy === "number" && Number.isFinite(val.wy) ? Math.round(val.wy) : y;
    const zOrder = typeof val.zOrder === "number" && Number.isFinite(val.zOrder) ? Math.floor(val.zOrder) : 0;
    return {
      overlayId,
      tileMode: typeof val.tileMode === "string" ? val.tileMode : "right",
      key: typeof val.key === "string" ? val.key : "",
      width,
      height,
      screenW: typeof val.screenW === "number" && val.screenW > 0 ? Math.round(val.screenW) : width,
      screenH: typeof val.screenH === "number" && val.screenH > 0 ? Math.round(val.screenH) : height,
      baseW,
      baseH,
      scale,
      x,
      y,
      wx,
      wy,
      zOrder,
      uiZoom: typeof val.uiZoom === "number" && val.uiZoom > 0.2 ? val.uiZoom : 1.0,
      suspended: Boolean(val.suspended) || !overlayId,
    };
  }
  return null;
}

function normalizeToolEntry(val) {
  if (!val) return null;
  if (typeof val === "string") {
    return {
      overlayId: val,
      key: "",
      width: 440,
      height: 600,
      baseW: 440,
      baseH: 600,
      scale: 1.0,
      x: 24,
      y: 32,
      wx: 24,
      wy: 32,
      zOrder: 0,
      minimized: false,
      suspended: false,
    };
  }
  if (typeof val === "object") {
    const overlayId = typeof val.overlayId === "string" ? val.overlayId : "";
    const suspended = Boolean(val.suspended);
    const minimized = Boolean(val.minimized) || (!overlayId && !suspended);
    const width = typeof val.width === "number" && val.width > 0 ? Math.round(val.width) : 440;
    const height = typeof val.height === "number" && val.height > 0 ? Math.round(val.height) : 600;
    const scale = clampWinScale(typeof val.scale === "number" ? val.scale : 1.0);
    const baseW =
      typeof val.baseW === "number" && val.baseW > 0 ? Math.round(val.baseW) : Math.round(width / scale);
    const baseH =
      typeof val.baseH === "number" && val.baseH > 0 ? Math.round(val.baseH) : Math.round(height / scale);
    const x = typeof val.x === "number" && Number.isFinite(val.x) ? Math.round(val.x) : 24;
    const y = typeof val.y === "number" && Number.isFinite(val.y) ? Math.round(val.y) : 32;
    const wx = typeof val.wx === "number" && Number.isFinite(val.wx) ? Math.round(val.wx) : x;
    const wy = typeof val.wy === "number" && Number.isFinite(val.wy) ? Math.round(val.wy) : y;
    const zOrder = typeof val.zOrder === "number" && Number.isFinite(val.zOrder) ? Math.floor(val.zOrder) : 0;
    return {
      overlayId,
      key: typeof val.key === "string" ? val.key : "",
      width,
      height,
      screenW: typeof val.screenW === "number" && val.screenW > 0 ? Math.round(val.screenW) : width,
      screenH: typeof val.screenH === "number" && val.screenH > 0 ? Math.round(val.screenH) : height,
      baseW,
      baseH,
      scale,
      x,
      y,
      wx,
      wy,
      zOrder,
      uiZoom: typeof val.uiZoom === "number" && val.uiZoom > 0.2 ? val.uiZoom : 1.0,
      minimized,
      suspended: suspended && !minimized,
    };
  }
  return null;
}

export function normalizeToolKind(kind) {
  if (kind === "changes" || kind === "fleet") return kind;
  return "files";
}

function normalizeNoteWinEntry(val) {
  if (!val) return null;
  if (typeof val === "string") {
    return {
      overlayId: val,
      key: "",
      width: 440,
      height: 340,
      baseW: 440,
      baseH: 340,
      scale: 1.0,
      x: 240,
      y: 120,
      wx: 240,
      wy: 120,
      zOrder: 0,
      minimized: false,
      suspended: false,
    };
  }
  if (typeof val === "object") {
    const overlayId = typeof val.overlayId === "string" ? val.overlayId : "";
    const suspended = Boolean(val.suspended);
    const minimized = Boolean(val.minimized) || (!overlayId && !suspended);
    const width = typeof val.width === "number" && val.width > 0 ? Math.round(val.width) : 440;
    const height = typeof val.height === "number" && val.height > 0 ? Math.round(val.height) : 340;
    const scale = clampWinScale(typeof val.scale === "number" ? val.scale : 1.0);
    const baseW =
      typeof val.baseW === "number" && val.baseW > 0 ? Math.round(val.baseW) : Math.round(width / scale);
    const baseH =
      typeof val.baseH === "number" && val.baseH > 0 ? Math.round(val.baseH) : Math.round(height / scale);
    const x = typeof val.x === "number" && Number.isFinite(val.x) ? Math.round(val.x) : 240;
    const y = typeof val.y === "number" && Number.isFinite(val.y) ? Math.round(val.y) : 120;
    const wx = typeof val.wx === "number" && Number.isFinite(val.wx) ? Math.round(val.wx) : x;
    const wy = typeof val.wy === "number" && Number.isFinite(val.wy) ? Math.round(val.wy) : y;
    const zOrder = typeof val.zOrder === "number" && Number.isFinite(val.zOrder) ? Math.floor(val.zOrder) : 0;
    return {
      overlayId,
      key: typeof val.key === "string" ? val.key : "",
      width,
      height,
      screenW: typeof val.screenW === "number" && val.screenW > 0 ? Math.round(val.screenW) : width,
      screenH: typeof val.screenH === "number" && val.screenH > 0 ? Math.round(val.screenH) : height,
      baseW,
      baseH,
      scale,
      x,
      y,
      wx,
      wy,
      zOrder,
      uiZoom: typeof val.uiZoom === "number" && val.uiZoom > 0.2 ? val.uiZoom : 1.0,
      minimized,
      suspended: suspended && !minimized,
    };
  }
  return null;
}

export function readOpenNotes() {
  const raw = shared(OPEN_NOTES_KEY);
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const existingIds = new Set(readNotesList().map((n) => n.id));
  const out = {};
  for (const [noteId, val] of Object.entries(raw)) {
    if (!existingIds.has(noteId)) continue;
    const entry = normalizeNoteWinEntry(val);
    if (entry) out[noteId] = entry;
  }
  return out;
}

export function isNoteVisible(noteId, notesMap = null) {
  if (!noteId) return false;
  const openNotes = notesMap || readOpenNotes();
  const entry = openNotes[noteId];
  return Boolean(entry && !entry.minimized && (entry.overlayId || entry.suspended));
}

export function getWindowDimensions(winKind, targetId, fallbackW = 600, fallbackH = 400) {
  const cam = readCamera();
  const z = cam.zoom || 1.0;
  if (winKind === "terminal" && targetId) {
    const rec = readOpenWins()[targetId];
    if (rec && rec.width > 0 && rec.height > 0) {
      return {
        width: Math.max(220, Math.round(rec.width * z)),
        height: Math.max(140, Math.round(rec.height * z)),
        rec,
      };
    }
  } else if (winKind === "tool" && targetId) {
    const rec = readOpenTools()[normalizeToolKind(targetId)];
    if (rec && rec.width > 0 && rec.height > 0) {
      return {
        width: Math.max(220, Math.round(rec.width * z)),
        height: Math.max(140, Math.round(rec.height * z)),
        rec,
      };
    }
  } else if (winKind === "note" && targetId) {
    const rec = readOpenNotes()[targetId];
    if (rec && rec.width > 0 && rec.height > 0) {
      return {
        width: Math.max(200, Math.round(rec.width * z)),
        height: Math.max(130, Math.round(rec.height * z)),
        rec,
      };
    }
  }
  return {
    width: Math.max(220, Math.round(fallbackW || 600)),
    height: Math.max(140, Math.round(fallbackH || 400)),
    rec: null,
  };
}

function buildFramedWindowLayout({
  isFocused = false,
  background = "background",
  titleH = 30,
  titleProps,
  bodyContent,
  winKind,
  targetId,
  winKey,
  width,
  height,
}) {
  const edgeMeta = {
    winKind,
    targetId,
    winKey,
    width,
    height,
    titleH,
    bodyBg: background,
    isFocused: Boolean(isFocused),
  };
  // Reactive 1px outer frame border is drawn live inside `edge.js` on all 4 sides so
  // clicking between floating terminals updates focus highlight instantly with zero remount!
  return {
    type: "column",
    background,
    resizable: false,
    children: [
      {
        type: "block",
        size: { px: EDGE_PX },
        content: { mod: "orrery", props: { role: "edge", side: "top", ...edgeMeta } },
      },
      {
        type: "row",
        size: { weight: 1 },
        resizable: false,
        children: [
          {
            type: "block",
            size: { px: EDGE_PX },
            content: { mod: "orrery", props: { role: "edge", side: "left", ...edgeMeta } },
          },
          {
            type: "column",
            size: { weight: 1 },
            resizable: false,
            children: [
              {
                type: "block",
                size: { px: titleH },
                content: { mod: "orrery", props: titleProps },
              },
              {
                type: "block",
                size: { weight: 1 },
                content: bodyContent,
              },
            ],
          },
          {
            type: "block",
            size: { px: EDGE_PX },
            content: { mod: "orrery", props: { role: "edge", side: "right", ...edgeMeta } },
          },
        ],
      },
      {
        type: "block",
        size: { px: EDGE_PX },
        content: { mod: "orrery", props: { role: "edge", side: "bottom", ...edgeMeta } },
      },
    ],
  };
}

export function readOpenWins() {
  const raw = shared(OPEN_WINS_KEY);
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out = {};
  for (const [addr, val] of Object.entries(raw)) {
    const entry = normalizeOpenWinEntry(val);
    if (addr && entry) out[addr] = entry;
  }
  return out;
}

export function readOpenTools() {
  const raw = shared(OPEN_TOOLS_KEY);
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out = {};
  for (const [kind, val] of Object.entries(raw)) {
    const entry = normalizeToolEntry(val);
    if (kind in TOOL_META && entry) out[kind] = entry;
  }
  return out;
}

// --- Persistent Cross-Type Window Layering (Z-Order) ---

const WIN_KIND_RANK = { terminal: 0, tool: 1, note: 2 };

export function compareWindowZOrder(a, b) {
  const dz = (a?.zOrder || 0) - (b?.zOrder || 0);
  if (dz !== 0) return dz;
  const dk = (WIN_KIND_RANK[a?.kind] ?? 3) - (WIN_KIND_RANK[b?.kind] ?? 3);
  if (dk !== 0) return dk;
  return String(a?.id || "").localeCompare(String(b?.id || ""));
}

export function rectsOverlap(a, b) {
  if (!a || !b) return false;
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function getMaxExistingWindowZOrder(wins = null, tools = null, notes = null) {
  let maxZ = 0;
  for (const rec of Object.values(wins || readOpenWins())) {
    if (rec && typeof rec.zOrder === "number" && rec.zOrder > maxZ) maxZ = rec.zOrder;
  }
  for (const rec of Object.values(tools || readOpenTools())) {
    if (rec && !rec.minimized && typeof rec.zOrder === "number" && rec.zOrder > maxZ) maxZ = rec.zOrder;
  }
  for (const rec of Object.values(notes || readOpenNotes())) {
    if (rec && !rec.minimized && typeof rec.zOrder === "number" && rec.zOrder > maxZ) maxZ = rec.zOrder;
  }
  return maxZ;
}

export function nextWindowZOrder() {
  const stored = Number(shared(WIN_Z_SEQ_KEY)) || 0;
  const maxExisting = getMaxExistingWindowZOrder();
  const next = Math.max(stored, maxExisting) + 1;
  setShared(WIN_Z_SEQ_KEY, next);
  return next;
}

function recordLastFocusedZTerm(addr) {
  const next = typeof addr === "string" ? addr : "";
  const prev = typeof shared(LAST_Z_TERM_KEY) === "string" ? shared(LAST_Z_TERM_KEY) : "";
  if (prev !== next) {
    setShared(LAST_Z_TERM_KEY, next);
  }
}

export function isStrictlyTopWindow(winKind, targetId) {
  if (!targetId) return false;
  const normId = winKind === "tool" ? normalizeToolKind(targetId) : targetId;
  const wins = readOpenWins();
  const tools = readOpenTools();
  const notes = readOpenNotes();
  const selfRec =
    winKind === "terminal"
      ? wins[normId]
      : winKind === "tool"
        ? tools[normId]
        : winKind === "note"
          ? notes[normId]
          : null;
  if (!selfRec) return false;
  if ((winKind === "tool" || winKind === "note") && selfRec.minimized) return false;
  const selfZ = typeof selfRec.zOrder === "number" ? selfRec.zOrder : 0;
  if (selfZ <= 0) return false;

  for (const [id, rec] of Object.entries(wins)) {
    if (!rec) continue;
    if (winKind === "terminal" && id === normId) continue;
    if ((rec.zOrder || 0) >= selfZ) return false;
  }
  for (const [id, rec] of Object.entries(tools)) {
    if (!rec || rec.minimized) continue;
    if (winKind === "tool" && id === normId) continue;
    if ((rec.zOrder || 0) >= selfZ) return false;
  }
  for (const [id, rec] of Object.entries(notes)) {
    if (!rec || rec.minimized) continue;
    if (winKind === "note" && id === normId) continue;
    if ((rec.zOrder || 0) >= selfZ) return false;
  }
  return true;
}

export function bringWindowToFront(winKind, targetId) {
  if (!targetId) return 0;
  const normId = winKind === "tool" ? normalizeToolKind(targetId) : targetId;
  if (isStrictlyTopWindow(winKind, normId)) {
    if (winKind === "terminal") recordLastFocusedZTerm(normId);
    const map =
      winKind === "terminal"
        ? readOpenWins()
        : winKind === "tool"
          ? readOpenTools()
          : readOpenNotes();
    return map[normId]?.zOrder || 0;
  }
  if (winKind === "terminal") {
    const wins = readOpenWins();
    const rec = wins[normId];
    if (!rec) return 0;
    const zOrder = nextWindowZOrder();
    wins[normId] = { ...rec, zOrder };
    setShared(OPEN_WINS_KEY, wins);
    recordLastFocusedZTerm(normId);
    return zOrder;
  }
  if (winKind === "tool") {
    const tools = readOpenTools();
    const rec = tools[normId];
    if (!rec || rec.minimized) return 0;
    const zOrder = nextWindowZOrder();
    tools[normId] = { ...rec, zOrder };
    setShared(OPEN_TOOLS_KEY, tools);
    return zOrder;
  }
  if (winKind === "note") {
    const notes = readOpenNotes();
    const rec = notes[normId];
    if (!rec || rec.minimized) return 0;
    const zOrder = nextWindowZOrder();
    notes[normId] = { ...rec, zOrder };
    setShared(OPEN_NOTES_KEY, notes);
    return zOrder;
  }
  return 0;
}

// Capture native Herdr terminal focus switches (e.g. clicking inside a `{ terminal }` body)
// into persistent `zOrder` without ever overriding a Tool/Note explicitly raised afterwards,
// and without promoting a background terminal while overlays are suspended.
export function syncFocusedTerminalZOrder() {
  if (isFocusMode()) return false;
  const cur = focused()?.terminal || "";
  if (!cur) return false;
  const wins = readOpenWins();
  const rec = wins[cur];
  if (!rec || !rec.overlayId || rec.suspended) return false;
  const lastSynced = typeof shared(LAST_Z_TERM_KEY) === "string" ? shared(LAST_Z_TERM_KEY) : "";
  if (cur !== lastSynced || (rec.zOrder || 0) <= 0) {
    bringWindowToFront("terminal", cur);
    return true;
  }
  return false;
}

// Pure z-order + overlap-occlusion planner for live native overlays vs. canvas cards:
// 1. Sorts all windows ascending by persistent `zOrder` across Terminals, Tools, and Notes.
// 2. Top-down occlusion pass: any lower-z window overlapping a higher-z suspended window
//    is also suspended on the canvas so a lower-z native overlay NEVER pops in front of a
//    higher-z canvas card (transitive across chains; non-overlapping windows stay live!).
// 3. Bottom-up mount pass: if an already-mounted higher-z window overlaps a lower-z window
//    that must be freshly mounted, remount the higher-z window after it so Herdr's native
//    overlay stack stays 100% faithful to `zOrder` (non-overlapping windows stay untouched!).
export function planLiveOverlaySync(items) {
  const sorted = [...(items || [])].map((it) => ({
    ...it,
    rect: { x: it.sx, y: it.sy, w: it.sw, h: it.sh },
    shouldMount: false,
    action: "noop",
  }));
  sorted.sort(compareWindowZOrder);

  // Pass 1 (top-down): enforce strict visual occlusion invariant against canvas cards
  const suspendedRects = [];
  for (let i = sorted.length - 1; i >= 0; i--) {
    const it = sorted[i];
    const occludedBySuspended = suspendedRects.some((r) => rectsOverlap(it.rect, r));
    if (it.fits && !occludedBySuspended) {
      it.shouldMount = true;
    } else {
      it.shouldMount = false;
      suspendedRects.push(it.rect);
    }
  }

  // Pass 2 (bottom-up): preserve exact native overlay stack order with minimal remounts
  const remountedRects = [];
  for (let i = 0; i < sorted.length; i++) {
    const it = sorted[i];
    if (!it.shouldMount) {
      it.action = it.hasOverlay ? "suspend" : "noop";
      continue;
    }
    const mustRemountForOverlap = remountedRects.some((r) => rectsOverlap(it.rect, r));
    if (!it.alreadySame || mustRemountForOverlap) {
      it.action = "mount";
      remountedRects.push(it.rect);
    } else {
      it.action = "keep";
    }
  }

  return sorted;
}

export function isToolVisible(kind, toolsMap = null) {
  const tool = normalizeToolKind(kind);
  const tools = toolsMap || readOpenTools();
  const entry = tools[tool];
  return Boolean(entry && !entry.minimized && (entry.overlayId || entry.suspended));
}

export function getOpenWindowAddrSet() {
  return new Set(Object.keys(readOpenWins()));
}

function getLoadingMachineSet() {
  const set = new Set();
  for (const m of machines() || []) {
    // Preserve state for both loading AND temporarily offline/unavailable remote SSH hosts
    // so reconnecting restores saved window layouts, planet positions, and custom callsigns!
    if (m && m.name && m.layout !== "ready") {
      set.add(m.name);
    }
  }
  return set;
}

export function pruneOpenWindows() {
  const current = readOpenWins();
  const keys = Object.keys(current);
  if (keys.length === 0) return current;

  const loadingMachines = getLoadingMachineSet();
  const liveAddrs = new Set();
  for (const tm of terminals() || []) {
    if (tm?.address) liveAddrs.add(tm.address);
  }
  for (const ag of agents() || []) {
    if (ag?.address) liveAddrs.add(ag.address);
  }
  for (const pn of panes() || []) {
    if (pn?.terminal) liveAddrs.add(pn.terminal);
  }

  let changed = false;
  const next = {};
  for (const addr of keys) {
    const mach = terminalMachineOf(addr);
    // Keep terminals belonging to machines still loading at startup
    if (loadingMachines.has(mach) || liveAddrs.has(addr)) {
      next[addr] = current[addr];
    } else {
      changed = true;
    }
  }
  if (changed) {
    setShared(OPEN_WINS_KEY, next);
  }
  return next;
}

export function pruneDeadState() {
  const loadingMachines = getLoadingMachineSet();

  // 1. Prune closed spaces from SPACE_POS_KEY (skipping loading machines)
  const spPos = readSpacePositions();
  const spIds = Object.keys(spPos);
  if (spIds.length > 0) {
    const liveSpaces = new Set((spaces() || []).map((s) => s?.id).filter(Boolean));
    let spChanged = false;
    const nextPos = {};
    for (const id of spIds) {
      const mach = terminalMachineOf(id);
      if (loadingMachines.has(mach) || liveSpaces.has(id)) {
        nextPos[id] = spPos[id];
      } else {
        spChanged = true;
      }
    }
    if (spChanged) setShared(SPACE_POS_KEY, nextPos);
  }

  // 2. Prune deleted notes from OPEN_NOTES_KEY
  const rawOpenNotes = shared(OPEN_NOTES_KEY);
  if (rawOpenNotes && typeof rawOpenNotes === "object" && !Array.isArray(rawOpenNotes)) {
    const validIds = new Set(readNotesList().map((n) => n.id));
    let notesChanged = false;
    const nextNotes = {};
    for (const [id, val] of Object.entries(rawOpenNotes)) {
      if (validIds.has(id)) {
        nextNotes[id] = val;
      } else {
        notesChanged = true;
      }
    }
    if (notesChanged) setShared(OPEN_NOTES_KEY, nextNotes);
  }

  // 3. Prune dead agents from module-scope elapsed maps & custom agent names
  const liveAgentAddrs = new Set((agents() || []).map((a) => a?.address).filter(Boolean));
  for (const addr of agentSeenAt.keys()) {
    if (!liveAgentAddrs.has(addr)) agentSeenAt.delete(addr);
  }
  for (const addr of agentStatusSig.keys()) {
    if (!liveAgentAddrs.has(addr)) agentStatusSig.delete(addr);
  }

  const rawNames = shared(AGENT_NAMES_KEY);
  if (rawNames && typeof rawNames === "object" && !Array.isArray(rawNames)) {
    const liveTermAddrs = new Set([
      ...(terminals() || []).map((t) => t?.address).filter(Boolean),
      ...(panes() || []).map((p) => p?.terminal).filter(Boolean),
      ...liveAgentAddrs,
    ]);
    let namesChanged = false;
    const nextNames = {};
    for (const [addr, val] of Object.entries(rawNames)) {
      const mach = terminalMachineOf(addr);
      if ((loadingMachines.has(mach) || liveTermAddrs.has(addr)) && typeof val === "string" && val.trim()) {
        nextNames[addr] = val.trim();
      } else {
        namesChanged = true;
      }
    }
    if (namesChanged) setShared(AGENT_NAMES_KEY, nextNames);
  }
}

export function clearWindowOverlayIfMatch(winKind, targetId, overlayId) {
  if (!overlayId || !targetId) return;
  if (winKind === "terminal") {
    const wins = readOpenWins();
    if (wins[targetId]?.overlayId === overlayId) {
      // Check if terminal still exists; if exited, drop entry, else mark suspended
      const stillAlive =
        (terminals() || []).some((t) => t?.address === targetId) ||
        (panes() || []).some((p) => p?.terminal === targetId);
      if (stillAlive) {
        wins[targetId] = { ...wins[targetId], overlayId: "", suspended: true };
      } else {
        delete wins[targetId];
      }
      setShared(OPEN_WINS_KEY, wins);
    }
  } else if (winKind === "tool") {
    const tool = normalizeToolKind(targetId);
    const tools = readOpenTools();
    if (tools[tool]?.overlayId === overlayId) {
      tools[tool] = { ...tools[tool], overlayId: "", suspended: true };
      setShared(OPEN_TOOLS_KEY, tools);
    }
  } else if (winKind === "note") {
    const notes = readOpenNotes();
    if (notes[targetId]?.overlayId === overlayId) {
      notes[targetId] = { ...notes[targetId], overlayId: "", suspended: true };
      setShared(OPEN_NOTES_KEY, notes);
    }
  }
}

// Reconcile persisted shared() overlay IDs once on fresh universe mount (restart / layout switch)
export function reconcileOverlaysOnMount(vpW, vpH, cam) {
  if (isFocusMode()) return;

  // Explicitly close any still-live overlays before wiping IDs so remounts never orphan duplicate windows
  const safeClose = (id) => {
    if (typeof id === "string" && id) {
      try {
        closeOverlay(id);
      } catch (_err) {
        // Ignore already-closed overlay
      }
    }
  };
  safeClose(readMenuBtnState().overlayId);
  safeClose(readLauncherState().overlayId);
  safeClose(shared(CTX_POPUP_KEY));

  setShared(MENU_BTN_KEY, { overlayId: "", y: -1 });
  setShared(LAUNCHER_POPUP_KEY, { overlayId: "", closedAt: 0 });
  setShared(CTX_POPUP_KEY, "");

  const wins = pruneOpenWindows();
  let winsChanged = false;
  for (const [addr, rec] of Object.entries(wins)) {
    if (rec?.overlayId) {
      safeClose(rec.overlayId);
      wins[addr] = { ...rec, overlayId: "", suspended: true };
      winsChanged = true;
    }
  }
  if (winsChanged) setShared(OPEN_WINS_KEY, wins);

  const tools = readOpenTools();
  let toolsChanged = false;
  for (const [kind, rec] of Object.entries(tools)) {
    if (rec?.overlayId) {
      safeClose(rec.overlayId);
      tools[kind] = { ...rec, overlayId: "", suspended: !rec.minimized };
      toolsChanged = true;
    }
  }
  if (toolsChanged) setShared(OPEN_TOOLS_KEY, tools);

  const notes = readOpenNotes();
  let notesChanged = false;
  for (const [nid, rec] of Object.entries(notes)) {
    if (rec?.overlayId) {
      safeClose(rec.overlayId);
      notes[nid] = { ...rec, overlayId: "", suspended: !rec.minimized };
      notesChanged = true;
    }
  }
  if (notesChanged) setShared(OPEN_NOTES_KEY, notes);

  pruneDeadState();
  syncLiveOverlaysToCamera(cam, vpW, vpH);
  ensureMenuButtonOnTop(vpW, vpH);
}

function clampWindowRect(x, y, width, height, vpW, vpH, minW = 240, minH = 160, bottomPad = 6) {
  const topM = getTopSafeMargin();
  const sidePad = 6;
  const effMinW = Math.min(minW, Math.max(180, vpW - sidePad * 2));
  const effMinH = Math.min(minH, Math.max(120, vpH - topM - bottomPad));
  const maxW = Math.max(effMinW, vpW - sidePad * 2);
  const maxH = Math.max(effMinH, vpH - topM - bottomPad);
  const cw = Math.max(effMinW, Math.min(maxW, Math.round(width)));
  const ch = Math.max(effMinH, Math.min(maxH, Math.round(height)));
  const maxX = Math.max(sidePad, vpW - cw - sidePad);
  const maxY = Math.max(topM, vpH - ch - bottomPad);
  const cx = Math.max(sidePad, Math.min(maxX, Math.round(x)));
  const cy = Math.max(topM, Math.min(maxY, Math.round(y)));
  return { x: cx, y: cy, width: cw, height: ch };
}

export function computeSnapRect(zone, vpW, vpH) {
  const w = Math.max(480, Math.round(vpW || getViewportDims().w || 1600));
  const h = Math.max(320, Math.round(vpH || getViewportDims().h || 1000));
  const marginX = 14;
  const topM = Math.max(14, getTopSafeMargin());
  const bottomM = getBottomSafeMargin();
  const gap = 10;
  const usableW = Math.max(300, w - marginX * 2);
  const usableH = Math.max(200, h - topM - bottomM);

  if (zone === "left") {
    const leftW = Math.floor((usableW - gap) / 2);
    return { x: marginX, y: topM, width: leftW, height: usableH, tileMode: "left" };
  }
  if (zone === "right") {
    const leftW = Math.floor((usableW - gap) / 2);
    const rightW = usableW - gap - leftW;
    return { x: marginX + leftW + gap, y: topM, width: rightW, height: usableH, tileMode: "right-half" };
  }
  return { x: marginX, y: topM, width: usableW, height: usableH, tileMode: "full" };
}

export function computeTileGeometry(tile, vpW, vpH, custom = null) {
  const w = Math.max(480, Math.round(vpW || getViewportDims().w || 1600));
  const h = Math.max(320, Math.round(vpH || getViewportDims().h || 1000));
  const marginX = 14;
  const topM = Math.max(14, getTopSafeMargin());
  const bottomM = getBottomSafeMargin();
  const usableW = Math.max(300, w - marginX * 2);
  const usableH = Math.max(200, h - topM - bottomM);

  if (
    custom &&
    typeof custom.width === "number" &&
    typeof custom.height === "number" &&
    typeof custom.x === "number" &&
    typeof custom.y === "number"
  ) {
    const rect = clampWindowRect(custom.x, custom.y, custom.width, custom.height, w, h, 240, 160, 6);
    return { tileMode: tile || "custom", ...rect };
  }

  if (tile === "left") return computeSnapRect("left", w, h);
  if (tile === "right-half") return computeSnapRect("right", w, h);
  if (tile === "full") return computeSnapRect("full", w, h);

  if (tile === "center") {
    const cw = Math.min(1080, Math.max(360, Math.round(usableW * 0.72)));
    const ch = Math.min(820, Math.max(240, Math.round(usableH * 0.9)));
    const rect = clampWindowRect(
      Math.round((w - cw) / 2),
      topM + Math.round((usableH - ch) / 2),
      cw,
      ch,
      w,
      h,
      240,
      160,
      bottomM
    );
    return { tileMode: "center", ...rect };
  }

  // Default single-window "right": sleek spacious stage leaving left cosmos planetoids open on landscape.
  const isLandscape = w >= 980 && w / Math.max(1, h) >= 1.15;
  if (!isLandscape) {
    return { tileMode: "full", x: marginX, y: topM, width: usableW, height: usableH };
  }
  const winW = Math.min(1220, Math.max(460, Math.round(usableW * 0.62)));
  const winX = Math.max(marginX, w - marginX - winW);
  return { tileMode: "right", x: winX, y: topM, width: winW, height: usableH };
}

function computeCascadeGeometry(openCount, vpW, vpH) {
  const w = Math.max(480, Math.round(vpW || getViewportDims().w || 1600));
  const h = Math.max(320, Math.round(vpH || getViewportDims().h || 1000));
  const marginX = 16;
  const topM = Math.max(14, getTopSafeMargin());
  const bottomM = getBottomSafeMargin();
  const usableW = Math.max(300, w - marginX * 2);
  const usableH = Math.max(200, h - topM - bottomM);
  const isLandscape = w >= 980 && w / Math.max(1, h) >= 1.15;

  // 1st open terminal: comfortable right-hand stage leaving planetoids visible on landscape,
  // or clean centered frame on narrow/portrait screens.
  if (openCount === 0) {
    if (!isLandscape) {
      const winW = Math.min(840, Math.round(usableW * 0.94));
      const winH = Math.min(720, Math.round(usableH * 0.78));
      const rect = clampWindowRect(
        Math.round((w - winW) / 2),
        topM + Math.round((usableH - winH) * 0.55),
        winW,
        winH,
        w,
        h,
        240,
        160,
        bottomM
      );
      return { tileMode: "center", ...rect };
    }
    const winW = Math.min(1160, Math.max(460, Math.round(usableW * 0.56)));
    const winH = Math.min(900, Math.max(280, Math.round(usableH * 0.94)));
    const rect = clampWindowRect(
      w - marginX - winW,
      topM + Math.round((usableH - winH) * 0.45),
      winW,
      winH,
      w,
      h,
      240,
      160,
      bottomM
    );
    return { tileMode: "right", ...rect };
  }

  // Subsequent terminals: crisp stepped cascade strictly within safe bounds.
  const step = Math.min(28, Math.max(16, Math.round(Math.min(usableW, usableH) * 0.032)));
  const idx = openCount % 6;
  const baseW = isLandscape
    ? Math.min(980, Math.max(420, Math.round(usableW * 0.48)))
    : Math.min(780, Math.round(usableW * 0.88));
  const baseH = Math.min(740, Math.max(240, Math.round(usableH * 0.72)));
  const rawX = Math.round(marginX + (usableW - baseW) * 0.36) + idx * step;
  const rawY = Math.round(topM + (usableH - baseH) * 0.25) + idx * step;
  const rect = clampWindowRect(rawX, rawY, baseW, baseH, w, h, 240, 160, bottomM);
  return { tileMode: "cascade", ...rect };
}

function openTerminalWindowDirect(addr, opts = {}) {
  if (!addr || isFocusMode()) return null;

  const vp = getViewportDims();
  const vpW = opts.vpW || vp.w;
  const vpH = opts.vpH || vp.h;
  const cam = opts.cam || readCamera();
  const z = cam.zoom || 1.0;

  const openWins = readOpenWins();
  const prev = openWins[addr] || null;
  const hasExplicitRect =
    typeof opts.width === "number" &&
    typeof opts.height === "number" &&
    (typeof opts.x === "number" || typeof opts.at?.x === "number") &&
    (typeof opts.y === "number" || typeof opts.at?.y === "number");
  const hasExplicitWorldPos = typeof opts.wx === "number" && typeof opts.wy === "number";

  let rawX = 0;
  let rawY = 0;
  let geom;
  if (hasExplicitRect) {
    rawX = typeof opts.x === "number" ? opts.x : opts.at.x;
    rawY = typeof opts.y === "number" ? opts.y : opts.at.y;
    const minW = Math.min(220, Math.round(opts.width));
    const minH = Math.min(140, Math.round(opts.height));
    const rect = clampWindowRect(rawX, rawY, opts.width, opts.height, vpW, vpH, minW, minH, 6);
    geom = { tileMode: opts.tile || "custom", ...rect };
  } else if (opts.tile) {
    geom = computeTileGeometry(opts.tile, vpW, vpH, null);
    rawX = geom.x;
    rawY = geom.y;
  } else if (prev && !opts.at) {
    const topM = getTopSafeMargin();
    const projX = Math.round(prev.wx * z + cam.camX);
    const projY = Math.round(prev.wy * z + cam.camY);
    const projW = Math.min(Math.max(220, vpW - 12), Math.max(220, Math.round(prev.width * z)));
    const projH = Math.min(Math.max(140, vpH - topM - 6), Math.max(140, Math.round(prev.height * z)));
    // Never teleport an already-placed window out of another sector onto the current screen!
    if (!fitsCleanlyInView(projX, projY, projW, projH, vpW, vpH) && !opts.allowTeleport) {
      if (!opts.preserveZ) {
        bringWindowToFront("terminal", addr);
      }
      if (!opts.skipFocus) {
        run("pane.focus", { terminal: addr });
      }
      return prev.overlayId || null;
    }
    rawX = projX;
    rawY = projY;
    const rect = clampWindowRect(projX, projY, projW, projH, vpW, vpH, 220, 140, 6);
    geom = { tileMode: prev.tileMode || "custom", ...rect };
  } else {
    const openCount = Object.keys(openWins).length;
    const base = computeCascadeGeometry(openCount, vpW, vpH);
    const projW = Math.max(220, Math.round((opts.worldW || base.width) * z));
    const projH = Math.max(140, Math.round((opts.worldH || base.height) * z));
    rawX = hasExplicitWorldPos ? Math.round(opts.wx * z + cam.camX) : base.x;
    rawY = hasExplicitWorldPos ? Math.round(opts.wy * z + cam.camY) : base.y;
    const rect = clampWindowRect(rawX, rawY, projW, projH, vpW, vpH, 220, 140, 6);
    geom = { tileMode: hasExplicitWorldPos ? "custom" : base.tileMode, ...rect };
  }

  const clamped =
    opts.at && !hasExplicitRect
      ? clampWindowRect(opts.at.x, opts.at.y, geom.width, geom.height, vpW, vpH, 220, 140, 6)
      : geom;
  const at = { x: clamped.x, y: clamped.y };
  const winW = clamped.width;
  const winH = clamped.height;

  // When syncing camera (`preserveWorld`), NEVER mutate a window's stored world coordinates or size!
  const worldPos = screenToWorld(at.x, at.y, { camX: cam.camX, camY: cam.camY, zoom: z });
  const wasClamped = Math.abs(at.x - Math.round(rawX)) > 2 || Math.abs(at.y - Math.round(rawY)) > 2;
  const wx = opts.preserveWorld && hasExplicitWorldPos
    ? Math.round(opts.wx)
    : hasExplicitRect && hasExplicitWorldPos && !wasClamped
      ? Math.round(opts.wx)
      : worldPos.x;
  const wy = opts.preserveWorld && hasExplicitWorldPos
    ? Math.round(opts.wy)
    : hasExplicitRect && hasExplicitWorldPos && !wasClamped
      ? Math.round(opts.wy)
      : worldPos.y;
  const worldW =
    typeof opts.worldW === "number"
      ? Math.round(opts.worldW)
      : prev && z < LIVE_ZOOM_MIN
        ? prev.width
        : Math.max(220, Math.round(winW / z));
  const worldH =
    typeof opts.worldH === "number"
      ? Math.round(opts.worldH)
      : prev && z < LIVE_ZOOM_MIN
        ? prev.height
        : Math.max(140, Math.round(winH / z));
  const isTileSnap = Boolean(opts.tile && opts.tile !== "custom");
  const scale = clampWinScale(
    isTileSnap ? 1.0 : typeof opts.scale === "number" ? opts.scale : prev?.scale ?? 1.0
  );
  const baseW =
    typeof opts.baseW === "number"
      ? Math.round(opts.baseW)
      : opts.resetBase || isTileSnap
        ? worldW
        : prev?.baseW || Math.round(worldW / scale);
  const baseH =
    typeof opts.baseH === "number"
      ? Math.round(opts.baseH)
      : opts.resetBase || isTileSnap
        ? worldH
        : prev?.baseH || Math.round(worldH / scale);

  // Always close any previous live overlay before mounting a replacement (no `key` -> no stale windows.json override!)
  const overlayKey = `orrery-term-${addr}`;
  for (const oldId of new Set([prev?.overlayId, opts.overlayId].filter(Boolean))) {
    try {
      closeOverlay(oldId);
    } catch (_err) {
      // Ignore already-closed overlay
    }
  }

  const zOrder =
    typeof opts.zOrder === "number" && Number.isFinite(opts.zOrder)
      ? Math.floor(opts.zOrder)
      : opts.preserveZ && prev && prev.zOrder > 0
        ? prev.zOrder
        : nextWindowZOrder();

  const isFocusedTerm = Boolean(
    typeof opts.isFocused === "boolean"
      ? opts.isFocused
      : !opts.skipFocus || focused()?.terminal === addr
  );

  // When zoomed out below 100%, NEVER mount an unscalable 14px native overlay (which triggers
  // SIGWINCH and explodes font size); place the terminal cleanly in world space as a scaled
  // interactive window card instead!
  if (z < LIVE_ZOOM_MIN && !opts.forceNativeOverlay) {
    openWins[addr] = {
      overlayId: "",
      tileMode: geom.tileMode,
      key: overlayKey,
      width: worldW,
      height: worldH,
      screenW: Math.round(worldW * z),
      screenH: Math.round(worldH * z),
      baseW,
      baseH,
      scale,
      x: Math.round(wx * z + cam.camX),
      y: Math.round(wy * z + cam.camY),
      wx,
      wy,
      zOrder,
      suspended: true,
    };
    setShared(OPEN_WINS_KEY, openWins);
    if (!opts.preserveZ || !opts.skipFocus) {
      recordLastFocusedZTerm(addr);
    }
    if (!opts.skipFocus) {
      run("pane.focus", { terminal: addr });
    }
    if (!opts.preserveWorld && !opts.skipFocus && !opts.noZoomGlide) {
      dispatchCosmosAction({ type: "focus-world-window", kind: "terminal", id: addr });
    }
    return null;
  }

  const overlayId = openOverlay({
    kind: "window",
    frame: "none",
    keep: false,
    width: winW,
    height: winH,
    at: layoutToWindowAt(at.x, at.y),
    layout: buildFramedWindowLayout({
      borderColor: "border",
      isFocused: isFocusedTerm,
      background: "background",
      titleH: 30,
      titleProps: { role: "winbar", terminal: addr, tileMode: geom.tileMode },
      bodyContent: { terminal: addr },
      winKind: "terminal",
      targetId: addr,
      winKey: overlayKey,
      width: winW,
      height: winH,
    }),
  });

  if (overlayId) {
    openWins[addr] = {
      overlayId,
      tileMode: geom.tileMode,
      key: overlayKey,
      width: worldW,
      height: worldH,
      screenW: winW,
      screenH: winH,
      baseW,
      baseH,
      scale,
      x: at.x,
      y: at.y,
      wx,
      wy,
      zOrder,
      uiZoom: getUiZoom(),
      suspended: false,
    };
    setShared(OPEN_WINS_KEY, openWins);
  } else if (prev?.overlayId) {
    openWins[addr] = { ...prev, overlayId: "", zOrder, suspended: true };
    setShared(OPEN_WINS_KEY, openWins);
  }

  if (!opts.preserveZ || !opts.skipFocus) {
    recordLastFocusedZTerm(addr);
  }
  if (!opts.skipFocus) {
    run("pane.focus", { terminal: addr });
  }
  if (!opts.skipMenuRaise) {
    ensureMenuButtonOnTop(vpW, vpH);
  }
  return overlayId;
}

export function openTerminalWindow(addr, opts = {}) {
  if (!addr) return null;
  pruneOpenWindows();
  return openTerminalWindowDirect(addr, opts);
}

// Compute pixel-exact, overlap-free, aspect-ratio-aware tiling cells for 1..N windows.
function computeSmartTileCells(count, usableW, usableH, originX, originY, gap) {
  if (count <= 0) return [];
  const aspect = usableW / Math.max(1, usableH);

  if (count === 1) {
    if (usableW >= 960 && aspect >= 1.15) {
      const winW = Math.min(1220, Math.max(460, Math.round(usableW * 0.62)));
      return [{ x: originX + usableW - winW, y: originY, w: winW, h: usableH, tileMode: "right" }];
    }
    return [{ x: originX, y: originY, w: usableW, h: usableH, tileMode: "full" }];
  }

  if (count === 2) {
    if (usableW >= 740 && aspect >= 0.92) {
      const leftW = Math.floor((usableW - gap) / 2);
      const rightW = usableW - gap - leftW;
      return [
        { x: originX, y: originY, w: leftW, h: usableH, tileMode: "left" },
        { x: originX + leftW + gap, y: originY, w: rightW, h: usableH, tileMode: "right-half" },
      ];
    }
    const topH = Math.floor((usableH - gap) / 2);
    const botH = usableH - gap - topH;
    return [
      { x: originX, y: originY, w: usableW, h: topH, tileMode: "custom" },
      { x: originX, y: originY + topH + gap, w: usableW, h: botH, tileMode: "custom" },
    ];
  }

  if (count === 3) {
    // Ultrawide or very short landscape: 3 clean equal columns
    if ((usableW >= 1650 && aspect >= 1.85) || (usableH < 460 && usableW >= 960)) {
      const c0 = Math.floor((usableW - gap * 2) / 3);
      const c1 = Math.floor((usableW - gap * 2 - c0) / 2);
      const c2 = usableW - gap * 2 - c0 - c1;
      return [
        { x: originX, y: originY, w: c0, h: usableH, tileMode: "custom" },
        { x: originX + c0 + gap, y: originY, w: c1, h: usableH, tileMode: "custom" },
        { x: originX + c0 + c1 + gap * 2, y: originY, w: c2, h: usableH, tileMode: "custom" },
      ];
    }
    // Standard landscape: 52% master left + 48% 2-stack right
    if (usableW >= 780 && aspect >= 0.92) {
      const leftW = Math.round((usableW - gap) * 0.52);
      const rightW = usableW - gap - leftW;
      const topH = Math.floor((usableH - gap) / 2);
      const botH = usableH - gap - topH;
      return [
        { x: originX, y: originY, w: leftW, h: usableH, tileMode: "left" },
        { x: originX + leftW + gap, y: originY, w: rightW, h: topH, tileMode: "custom" },
        { x: originX + leftW + gap, y: originY + topH + gap, w: rightW, h: botH, tileMode: "custom" },
      ];
    }
    // Portrait / very narrow: 3 equal horizontal rows
    const r0 = Math.floor((usableH - gap * 2) / 3);
    const r1 = Math.floor((usableH - gap * 2 - r0) / 2);
    const r2 = usableH - gap * 2 - r0 - r1;
    return [
      { x: originX, y: originY, w: usableW, h: r0, tileMode: "custom" },
      { x: originX, y: originY + r0 + gap, w: usableW, h: r1, tileMode: "custom" },
      { x: originX, y: originY + r0 + r1 + gap * 2, w: usableW, h: r2, tileMode: "custom" },
    ];
  }

  // 4+ windows: choose (cols, rows) that produces the most readable terminal aspect ratio (~1.25),
  // AND expand the last row evenly across 100% width so odd counts (5, 7, ...) never leave dead holes!
  let bestCols = 2;
  let bestScore = Infinity;
  const maxCols = Math.min(count, Math.max(2, Math.floor((usableW + gap) / 260)));
  for (let c = 1; c <= maxCols; c++) {
    const r = Math.ceil(count / c);
    const cw = (usableW - gap * (c - 1)) / c;
    const ch = (usableH - gap * (r - 1)) / r;
    if (cw < 200 || ch < 130) continue;
    const cellAspect = cw / Math.max(1, ch);
    const score = Math.abs(Math.log(cellAspect / 1.25)) + (c * r - count) * 0.08;
    if (score < bestScore) {
      bestScore = score;
      bestCols = c;
    }
  }

  const rows = Math.ceil(count / bestCols);
  const cells = [];
  let rowY = originY;
  let remaining = count;

  for (let r = 0; r < rows; r++) {
    const rowsLeft = rows - r;
    const rowH =
      r === rows - 1
        ? originY + usableH - rowY
        : Math.floor((originY + usableH - rowY - gap * (rowsLeft - 1)) / rowsLeft);
    const itemsInRow = r === rows - 1 ? remaining : bestCols;
    let colX = originX;
    for (let c = 0; c < itemsInRow; c++) {
      const colsLeft = itemsInRow - c;
      const cellW =
        c === itemsInRow - 1
          ? originX + usableW - colX
          : Math.floor((originX + usableW - colX - gap * (colsLeft - 1)) / colsLeft);
      cells.push({ x: colX, y: rowY, w: cellW, h: rowH, tileMode: "custom" });
      colX += cellW + gap;
    }
    rowY += rowH + gap;
    remaining -= itemsInRow;
  }

  return cells;
}

export function tileAllOpenWindows(vpW, vpH, opts = {}) {
  if (isFocusMode()) return 0;
  const openWins = pruneOpenWindows();
  const liveTerms = new Set((terminals() || []).map((tm) => tm?.address).filter(Boolean));
  const termAddrs = Object.keys(openWins).filter((addr) => liveTerms.size === 0 || liveTerms.has(addr));

  for (const extra of opts.extraAddrs || []) {
    if (extra && !termAddrs.includes(extra)) {
      termAddrs.push(extra);
    }
  }

  // Collect visible tools & notes too so tiling NEVER buries open desktop tools underneath terminals
  const openTools = readOpenTools();
  const visibleTools = TOOL_ORDER.filter((k) => {
    const r = openTools[k];
    return r && !r.minimized && (r.overlayId || r.suspended);
  });
  const openNotes = readOpenNotes();
  const visibleNotes = Object.keys(openNotes).filter((nid) => {
    const r = openNotes[nid];
    return r && !r.minimized && (r.overlayId || r.suspended);
  });

  // Sort stably by reading order (terminals first, preserving left-to-right spatial order)
  const sortBySpot = (items, map) =>
    [...items].sort((a, b) => {
      const ra = map[a];
      const rb = map[b];
      const ya = Math.round((ra?.wy ?? ra?.y ?? 0) / 120);
      const yb = Math.round((rb?.wy ?? rb?.y ?? 0) / 120);
      if (ya !== yb) return ya - yb;
      const xa = ra?.wx ?? ra?.x ?? 0;
      const xb = rb?.wx ?? rb?.x ?? 0;
      if (xa !== xb) return xa - xb;
      return String(a).localeCompare(String(b));
    });

  const orderedItems = [
    ...sortBySpot(termAddrs, openWins).map((id) => ({ kind: "terminal", id })),
    ...sortBySpot(visibleTools, openTools).map((id) => ({ kind: "tool", id })),
    ...sortBySpot(visibleNotes, openNotes).map((id) => ({ kind: "note", id })),
  ];

  if (orderedItems.length === 0) return 0;

  const vp = getViewportDims();
  const w = Math.max(480, Math.round(vpW || vp.w || 1600));
  const h = Math.max(320, Math.round(vpH || vp.h || 1000));

  // Normalize camera cleanly to 100% home view and broadcast via external seq so `universe` stays in sync!
  const cam = writeCamera(0, 0, 1.0, { external: true });
  const prevFocused = opts.focusAddr || focused()?.terminal || null;
  const focusAddr = prevFocused && termAddrs.includes(prevFocused) ? prevFocused : termAddrs[0] || null;

  const marginX = 14;
  const topM = Math.max(14, getTopSafeMargin());
  const bottomM = getBottomSafeMargin();
  const gap = 10;
  const usableW = Math.max(300, w - marginX * 2);
  const usableH = Math.max(200, h - topM - bottomM);

  const cells = computeSmartTileCells(orderedItems.length, usableW, usableH, marginX, topM, gap);

  for (let i = 0; i < orderedItems.length; i++) {
    const item = orderedItems[i];
    const cell = cells[i];
    if (!cell) continue;
    if (item.kind === "terminal") {
      openTerminalWindowDirect(item.id, {
        vpW: w,
        vpH: h,
        cam,
        tile: cell.tileMode,
        x: cell.x,
        y: cell.y,
        width: cell.w,
        height: cell.h,
        wx: cell.x,
        wy: cell.y,
        worldW: cell.w,
        worldH: cell.h,
        scale: 1.0,
        resetBase: true,
        preserveZ: true,
        forceMove: true,
        skipFocus: true,
        skipMenuRaise: true,
        isFocused: item.id === focusAddr,
      });
    } else if (item.kind === "tool") {
      openToolWindow(item.id, w, h, {
        cam,
        x: cell.x,
        y: cell.y,
        width: cell.w,
        height: cell.h,
        wx: cell.x,
        wy: cell.y,
        worldW: cell.w,
        worldH: cell.h,
        scale: 1.0,
        resetBase: true,
        preserveZ: true,
        skipMenuRaise: true,
      });
    } else if (item.kind === "note") {
      openNoteWindow(item.id, {
        vpW: w,
        vpH: h,
        cam,
        x: cell.x,
        y: cell.y,
        width: cell.w,
        height: cell.h,
        wx: cell.x,
        wy: cell.y,
        worldW: cell.w,
        worldH: cell.h,
        scale: 1.0,
        resetBase: true,
        preserveZ: true,
        skipMenuRaise: true,
      });
    }
  }

  if (focusAddr) {
    bringWindowToFront("terminal", focusAddr);
    run("pane.focus", { terminal: focusAddr });
  }
  ensureMenuButtonOnTop(w, h);
  return orderedItems.length;
}

export function minimizeTerminalWindow(addr, overlayId = null, _opts = {}) {
  const openWins = readOpenWins();
  const idToClose = overlayId || (addr ? openWins[addr]?.overlayId : null);
  if (idToClose) {
    try {
      closeOverlay(idToClose);
    } catch (_err) {
      // Ignore already-closed overlay
    }
  }
  let removed = false;
  if (addr && addr in openWins) {
    delete openWins[addr];
    removed = true;
  } else if (overlayId) {
    for (const [k, v] of Object.entries(openWins)) {
      if (v?.overlayId === overlayId) {
        delete openWins[k];
        removed = true;
      }
    }
  }
  if (removed) {
    setShared(OPEN_WINS_KEY, openWins);
  }
}

export function closeAllTerminalWindows() {
  const openWins = readOpenWins();
  const entries = Object.values(openWins);
  if (entries.length === 0) return;
  for (const entry of entries) {
    if (entry?.overlayId) {
      try {
        closeOverlay(entry.overlayId);
      } catch (_err) {
        // Ignore already-closed overlay
      }
    }
  }
  setShared(OPEN_WINS_KEY, {});
}

export function minimizeAllWindows() {
  closeAllTerminalWindows();
  const tools = readOpenTools();
  let toolsChanged = false;
  for (const [kind, entry] of Object.entries(tools)) {
    if (entry && !entry.minimized && (entry.overlayId || entry.suspended)) {
      if (entry.overlayId) {
        try {
          closeOverlay(entry.overlayId);
        } catch (_err) {
          // Ignore already-closed overlay
        }
      }
      tools[kind] = { ...entry, overlayId: "", minimized: true, suspended: false };
      toolsChanged = true;
    }
  }
  if (toolsChanged) {
    setShared(OPEN_TOOLS_KEY, tools);
  }

  const openNotes = readOpenNotes();
  let notesChanged = false;
  for (const [noteId, entry] of Object.entries(openNotes)) {
    if (entry && !entry.minimized && (entry.overlayId || entry.suspended)) {
      if (entry.overlayId) {
        try {
          closeOverlay(entry.overlayId);
        } catch (_err) {
          // Ignore already-closed overlay
        }
      }
      openNotes[noteId] = { ...entry, overlayId: "", minimized: true, suspended: false };
      notesChanged = true;
    }
  }
  if (notesChanged) {
    setShared(OPEN_NOTES_KEY, openNotes);
  }
}

export function toggleShowDesktop(vpW, vpH) {
  const vp = getViewportDims();
  const w = vpW || vp.w;
  const h = vpH || vp.h;

  syncFocusedTerminalZOrder();

  const openWins = pruneOpenWindows();
  const openTermEntries = Object.entries(openWins).map(([addr, rec]) => ({
    addr,
    wx: rec.wx,
    wy: rec.wy,
    width: rec.width,
    height: rec.height,
    baseW: rec.baseW,
    baseH: rec.baseH,
    scale: rec.scale,
    tileMode: rec.tileMode,
    zOrder: rec.zOrder || 0,
  }));
  const openTools = readOpenTools();
  const visibleTools = Object.entries(openTools)
    .filter(([, entry]) => entry && !entry.minimized && (entry.overlayId || entry.suspended))
    .map(([kind, entry]) => ({ kind, zOrder: entry.zOrder || 0 }));
  const openNotes = readOpenNotes();
  const visibleNotes = Object.entries(openNotes)
    .filter(([, entry]) => entry && !entry.minimized && (entry.overlayId || entry.suspended))
    .map(([noteId, entry]) => ({ id: noteId, zOrder: entry.zOrder || 0 }));

  if (openTermEntries.length > 0 || visibleTools.length > 0 || visibleNotes.length > 0) {
    setShared(DESKTOP_STASH_KEY, {
      terminals: openTermEntries,
      tools: visibleTools,
      notes: visibleNotes,
    });
    minimizeAllWindows();
    return "hidden";
  }

  const rawStash = shared(DESKTOP_STASH_KEY);
  const stashTerms = Array.isArray(rawStash?.terminals) ? rawStash.terminals : [];
  const stashTools = Array.isArray(rawStash?.tools) ? rawStash.tools : [];
  const stashNotes = Array.isArray(rawStash?.notes) ? rawStash.notes : [];
  if (stashTerms.length === 0 && stashTools.length === 0 && stashNotes.length === 0) {
    return "empty";
  }

  setShared(DESKTOP_STASH_KEY, { terminals: [], tools: [], notes: [] });

  const liveAddrs = new Set((terminals() || []).map((tm) => tm?.address).filter(Boolean));
  const restoreQueue = [];
  for (const rawItem of stashTerms) {
    const item = typeof rawItem === "string" ? { addr: rawItem, zOrder: 0 } : rawItem;
    if (item?.addr && (liveAddrs.size === 0 || liveAddrs.has(item.addr))) {
      restoreQueue.push({ kind: "terminal", id: item.addr, zOrder: item.zOrder || 0, item });
    }
  }
  for (const rawTool of stashTools) {
    const kind = typeof rawTool === "string" ? rawTool : rawTool?.kind;
    const zOrder = typeof rawTool === "object" && rawTool ? rawTool.zOrder || 0 : 0;
    if (kind && kind in TOOL_META) {
      restoreQueue.push({ kind: "tool", id: kind, zOrder });
    }
  }
  for (const rawNote of stashNotes) {
    const noteId = typeof rawNote === "string" ? rawNote : rawNote?.id;
    const zOrder = typeof rawNote === "object" && rawNote ? rawNote.zOrder || 0 : 0;
    if (noteId && getNoteById(noteId)) {
      restoreQueue.push({ kind: "note", id: noteId, zOrder });
    }
  }

  restoreQueue.sort(compareWindowZOrder);
  let topRestoredTerm = null;
  for (const entry of restoreQueue) {
    if (entry.kind === "terminal") {
      const item = entry.item;
      openTerminalWindowDirect(entry.id, {
        vpW: w,
        vpH: h,
        ...(typeof item.wx === "number" ? { wx: item.wx, wy: item.wy } : {}),
        ...(typeof item.width === "number" ? { worldW: item.width, worldH: item.height } : {}),
        ...(typeof item.baseW === "number" ? { baseW: item.baseW, baseH: item.baseH } : {}),
        ...(typeof item.scale === "number" ? { scale: item.scale } : {}),
        preserveZ: entry.zOrder > 0,
        ...(entry.zOrder > 0 ? { zOrder: entry.zOrder } : {}),
        skipFocus: true,
        skipMenuRaise: true,
      });
      topRestoredTerm = entry.id;
    } else if (entry.kind === "tool") {
      openToolWindow(entry.id, w, h, {
        preserveZ: entry.zOrder > 0,
        ...(entry.zOrder > 0 ? { zOrder: entry.zOrder } : {}),
        skipMenuRaise: true,
      });
    } else if (entry.kind === "note") {
      openNoteWindow(entry.id, {
        vpW: w,
        vpH: h,
        preserveZ: entry.zOrder > 0,
        ...(entry.zOrder > 0 ? { zOrder: entry.zOrder } : {}),
        skipMenuRaise: true,
      });
    }
  }

  const lastEntry = restoreQueue[restoreQueue.length - 1] || null;
  if (topRestoredTerm && lastEntry?.kind === "terminal" && lastEntry.id === topRestoredTerm) {
    recordLastFocusedZTerm(topRestoredTerm);
    run("pane.focus", { terminal: topRestoredTerm });
  }

  ensureMenuButtonOnTop(w, h);
  return "restored";
}

export function closeAndEndTerminal(addr, overlayId = null) {
  minimizeTerminalWindow(addr, overlayId);
  if (!addr) return;
  const paneInfo = (panes() || []).find((p) => p.terminal === addr);
  if (paneInfo?.pane) {
    run("pane.close", { pane: paneInfo.pane });
  } else {
    run("terminal.kill", { terminal: addr });
  }
}

// --- Desktop App / Tool Floating Windows (`files`, `changes`, `fleet`) ---

function defaultToolRect(tool, w, h) {
  const topM = Math.max(14, getTopSafeMargin());
  const bottomM = getBottomSafeMargin();
  const usableW = Math.max(300, w - 32);
  const usableH = Math.max(200, h - topM - bottomM);
  if (tool === "fleet") {
    const width = Math.min(700, Math.min(usableW, Math.max(360, Math.round(w * 0.44))));
    const height = Math.min(680, Math.min(usableH, Math.max(300, Math.round(usableH * 0.8))));
    return {
      width,
      height,
      x: Math.max(16, Math.round((w - width) / 2)),
      y: topM + Math.max(0, Math.round((usableH - height) * 0.35)),
    };
  }
  if (tool === "changes") {
    const width = Math.min(500, Math.min(usableW, Math.max(320, Math.round(w * 0.32))));
    const height = Math.min(680, Math.min(usableH, Math.max(300, Math.round(usableH * 0.86))));
    return {
      width,
      height,
      x: Math.min(Math.max(16, w - width - 16), 56),
      y: topM + Math.max(0, Math.round((usableH - height) * 0.25)),
    };
  }
  // files
  const width = Math.min(460, Math.min(usableW, Math.max(300, Math.round(w * 0.28))));
  const height = Math.min(680, Math.min(usableH, Math.max(300, Math.round(usableH * 0.86))));
  return {
    width,
    height,
    x: 16,
    y: topM + Math.max(0, Math.round((usableH - height) * 0.18)),
  };
}

function toolBodyContent(tool) {
  if (tool === "fleet") return { mod: "orrery", props: { role: "fleet" } };
  return { mod: tool };
}

export function openToolWindow(kind, vpW, vpH, opts = {}) {
  const tool = normalizeToolKind(kind);
  const vp = getViewportDims();
  const w = Math.max(640, Math.round(vpW || vp.w || 1600));
  const h = Math.max(420, Math.round(vpH || vp.h || 1000));
  const cam = opts.cam || readCamera();
  const z = cam.zoom || 1.0;

  const tools = readOpenTools();
  const prev = tools[tool] || null;
  const def = defaultToolRect(tool, w, h);

  const hasExplicitRect = typeof opts.width === "number" && typeof opts.height === "number";
  const rawW = hasExplicitRect ? opts.width : prev ? Math.round(prev.width * z) : Math.round(def.width * z);
  const rawH = hasExplicitRect ? opts.height : prev ? Math.round(prev.height * z) : Math.round(def.height * z);
  const rawX =
    typeof opts.x === "number"
      ? opts.x
      : prev
        ? Math.round(prev.wx * z + cam.camX)
        : def.x;
  const rawY =
    typeof opts.y === "number"
      ? opts.y
      : prev
        ? Math.round(prev.wy * z + cam.camY)
        : def.y;
  const { x, y, width, height } = clampWindowRect(rawX, rawY, rawW, rawH, w, h, 220, 140);

  const worldPos = screenToWorld(x, y, { camX: cam.camX, camY: cam.camY, zoom: z });
  const wasClamped = Math.abs(x - Math.round(rawX)) > 2 || Math.abs(y - Math.round(rawY)) > 2;
  const wx =
    typeof opts.wx === "number" && (opts.preserveWorld || !wasClamped)
      ? Math.round(opts.wx)
      : worldPos.x;
  const wy =
    typeof opts.wy === "number" && (opts.preserveWorld || !wasClamped)
      ? Math.round(opts.wy)
      : worldPos.y;
  const worldW =
    typeof opts.worldW === "number"
      ? Math.round(opts.worldW)
      : z < LIVE_ZOOM_MIN
        ? prev?.width || def.width
        : Math.max(260, Math.round(width / z));
  const worldH =
    typeof opts.worldH === "number"
      ? Math.round(opts.worldH)
      : z < LIVE_ZOOM_MIN
        ? prev?.height || def.height
        : Math.max(180, Math.round(height / z));
  const scale = clampWinScale(typeof opts.scale === "number" ? opts.scale : prev?.scale ?? 1.0);
  const baseW =
    typeof opts.baseW === "number"
      ? Math.round(opts.baseW)
      : opts.resetBase
        ? worldW
        : prev?.baseW || Math.round(worldW / scale);
  const baseH =
    typeof opts.baseH === "number"
      ? Math.round(opts.baseH)
      : opts.resetBase
        ? worldH
        : prev?.baseH || Math.round(worldH / scale);

  for (const oldId of new Set([opts.overlayId, prev?.overlayId].filter(Boolean))) {
    try {
      closeOverlay(oldId);
    } catch (_err) {
      // Ignore already-closed overlay
    }
  }

  const overlayKey = `orrery-tool-${tool}`;
  const zOrder =
    typeof opts.zOrder === "number" && Number.isFinite(opts.zOrder)
      ? Math.floor(opts.zOrder)
      : opts.preserveZ && prev && prev.zOrder > 0
        ? prev.zOrder
        : nextWindowZOrder();

  if (z < LIVE_ZOOM_MIN && !opts.forceNativeOverlay && !isFocusMode()) {
    tools[tool] = {
      overlayId: "",
      key: overlayKey,
      width: worldW,
      height: worldH,
      screenW: Math.round(worldW * z),
      screenH: Math.round(worldH * z),
      baseW,
      baseH,
      scale,
      x: Math.round(wx * z + cam.camX),
      y: Math.round(wy * z + cam.camY),
      wx,
      wy,
      zOrder,
      minimized: false,
      suspended: true,
    };
    setShared(OPEN_TOOLS_KEY, tools);
    if (!opts.preserveWorld && !opts.noZoomGlide) {
      dispatchCosmosAction({ type: "focus-world-window", kind: "tool", id: tool });
    }
    return null;
  }

  const overlayId = openOverlay({
    kind: "window",
    frame: "none",
    keep: false,
    width,
    height,
    at: layoutToWindowAt(x, y),
    layout: buildFramedWindowLayout({
      borderColor: "border",
      background: "surface",
      titleH: 28,
      titleProps: { role: "toolwin", tool },
      bodyContent: toolBodyContent(tool),
      winKind: "tool",
      targetId: tool,
      winKey: overlayKey,
      width,
      height,
    }),
  });

  if (overlayId) {
    tools[tool] = {
      overlayId,
      key: overlayKey,
      width: worldW,
      height: worldH,
      screenW: width,
      screenH: height,
      baseW,
      baseH,
      scale,
      x,
      y,
      wx,
      wy,
      zOrder,
      uiZoom: getUiZoom(),
      minimized: false,
      suspended: false,
    };
    setShared(OPEN_TOOLS_KEY, tools);
  } else if (prev?.overlayId) {
    tools[tool] = { ...prev, overlayId: "", zOrder, suspended: !prev.minimized };
    setShared(OPEN_TOOLS_KEY, tools);
  }
  if (!opts.skipMenuRaise) {
    ensureMenuButtonOnTop(w, h);
  }
  return overlayId;
}

export function minimizeToolWindow(kind, overlayId = null) {
  const tool = normalizeToolKind(kind);
  const tools = readOpenTools();
  const prev = tools[tool] || null;
  const idToClose = overlayId || prev?.overlayId || null;
  if (idToClose) {
    try {
      closeOverlay(idToClose);
    } catch (_err) {
      // Ignore already-closed overlay
    }
  }
  tools[tool] = {
    ...(prev || {}),
    overlayId: "",
    key: prev?.key || "",
    width: prev?.width || 440,
    height: prev?.height || 600,
    x: prev?.x ?? 24,
    y: prev?.y ?? 32,
    wx: prev?.wx ?? prev?.x ?? 24,
    wy: prev?.wy ?? prev?.y ?? 32,
    minimized: true,
    suspended: false,
  };
  setShared(OPEN_TOOLS_KEY, tools);
}

export function closeToolWindow(kind, overlayId = null) {
  const tool = normalizeToolKind(kind);
  const tools = readOpenTools();
  const idToClose = overlayId || tools[tool]?.overlayId || null;
  if (idToClose) {
    try {
      closeOverlay(idToClose);
    } catch (_err) {
      // Ignore already-closed overlay
    }
  }
  if (tool in tools) {
    delete tools[tool];
    setShared(OPEN_TOOLS_KEY, tools);
  }
}

export function closeAllToolWindows() {
  const tools = readOpenTools();
  const entries = Object.entries(tools);
  if (entries.length === 0) return;
  for (const [, entry] of entries) {
    if (entry?.overlayId) {
      try {
        closeOverlay(entry.overlayId);
      } catch (_err) {
        // Ignore already-closed overlay
      }
    }
  }
  setShared(OPEN_TOOLS_KEY, {});
}

export function toggleToolWindow(kind, vpW, vpH) {
  const tool = normalizeToolKind(kind);
  const tools = readOpenTools();
  if (isToolVisible(tool, tools)) {
    minimizeToolWindow(tool, tools[tool].overlayId);
    return false;
  }
  openToolWindow(tool, vpW, vpH);
  return true;
}

// --- Physical Scratchpad Note Floating Windows (`openNoteWindow`) ---

export function openNoteWindow(noteId, opts = {}) {
  if (!noteId) return null;
  const note = getNoteById(noteId);
  if (!note) return null;

  const vp = getViewportDims();
  const w = Math.max(640, Math.round(opts.vpW || vp.w || 1600));
  const h = Math.max(420, Math.round(opts.vpH || vp.h || 1000));
  const cam = opts.cam || readCamera();
  const z = cam.zoom || 1.0;

  const openNotes = readOpenNotes();
  const prev = openNotes[noteId] || null;

  const hasExplicitRect = typeof opts.width === "number" && typeof opts.height === "number";
  const rawW = hasExplicitRect ? opts.width : prev ? Math.round(prev.width * z) : Math.round(440 * z);
  const rawH = hasExplicitRect ? opts.height : prev ? Math.round(prev.height * z) : Math.round(340 * z);
  const prelimW = Math.max(200, Math.min(w - 16, Math.round(rawW)));
  const prelimH = Math.max(130, Math.min(h - 16, Math.round(rawH)));

  let rawX;
  let rawY;
  if (typeof opts.x === "number" && typeof opts.y === "number") {
    rawX = opts.x;
    rawY = opts.y;
  } else if (prev && !opts.forceNear) {
    rawX = Math.round(prev.wx * z + cam.camX);
    rawY = Math.round(prev.wy * z + cam.camY);
  } else if (typeof opts.nearX === "number" && typeof opts.nearY === "number") {
    const rightCandidate = opts.nearX + Math.round(186 * z);
    rawX =
      rightCandidate + prelimW <= w - 12
        ? rightCandidate
        : Math.max(8, opts.nearX - prelimW - 18);
    rawY = opts.nearY - 18;
  } else {
    const idx = Object.keys(openNotes).length;
    rawX = Math.max(24, Math.round((w - prelimW) / 2) + (idx % 4) * 28);
    rawY = Math.max(28, Math.round((h - prelimH) * 0.32) + (idx % 4) * 24);
  }

  const { x, y, width, height } = clampWindowRect(rawX, rawY, prelimW, prelimH, w, h, 200, 130);

  const worldPos = screenToWorld(x, y, { camX: cam.camX, camY: cam.camY, zoom: z });
  const wasClamped = Math.abs(x - Math.round(rawX)) > 2 || Math.abs(y - Math.round(rawY)) > 2;
  const wx =
    typeof opts.wx === "number" && (opts.preserveWorld || !wasClamped)
      ? Math.round(opts.wx)
      : worldPos.x;
  const wy =
    typeof opts.wy === "number" && (opts.preserveWorld || !wasClamped)
      ? Math.round(opts.wy)
      : worldPos.y;
  const worldW =
    typeof opts.worldW === "number"
      ? Math.round(opts.worldW)
      : z < LIVE_ZOOM_MIN
        ? prev?.width || 440
        : Math.max(260, Math.round(width / z));
  const worldH =
    typeof opts.worldH === "number"
      ? Math.round(opts.worldH)
      : z < LIVE_ZOOM_MIN
        ? prev?.height || 340
        : Math.max(180, Math.round(height / z));
  const scale = clampWinScale(typeof opts.scale === "number" ? opts.scale : prev?.scale ?? 1.0);
  const baseW =
    typeof opts.baseW === "number"
      ? Math.round(opts.baseW)
      : opts.resetBase
        ? worldW
        : prev?.baseW || Math.round(worldW / scale);
  const baseH =
    typeof opts.baseH === "number"
      ? Math.round(opts.baseH)
      : opts.resetBase
        ? worldH
        : prev?.baseH || Math.round(worldH / scale);

  for (const oldId of new Set([opts.overlayId, prev?.overlayId].filter(Boolean))) {
    try {
      closeOverlay(oldId);
    } catch (_err) {
      // Ignore already-closed overlay
    }
  }

  const overlayKey = `orrery-note-${noteId}`;
  const zOrder =
    typeof opts.zOrder === "number" && Number.isFinite(opts.zOrder)
      ? Math.floor(opts.zOrder)
      : opts.preserveZ && prev && prev.zOrder > 0
        ? prev.zOrder
        : nextWindowZOrder();

  if (z < LIVE_ZOOM_MIN && !opts.forceNativeOverlay && !isFocusMode()) {
    openNotes[noteId] = {
      overlayId: "",
      key: overlayKey,
      width: worldW,
      height: worldH,
      screenW: Math.round(worldW * z),
      screenH: Math.round(worldH * z),
      baseW,
      baseH,
      scale,
      x: Math.round(wx * z + cam.camX),
      y: Math.round(wy * z + cam.camY),
      wx,
      wy,
      zOrder,
      minimized: false,
      suspended: true,
    };
    setShared(OPEN_NOTES_KEY, openNotes);
    if (!opts.preserveWorld && !opts.noZoomGlide) {
      dispatchCosmosAction({ type: "focus-world-window", kind: "note", id: noteId });
    }
    return null;
  }

  const overlayId = openOverlay({
    kind: "window",
    frame: "none",
    keep: false,
    width,
    height,
    at: layoutToWindowAt(x, y),
    layout: buildFramedWindowLayout({
      borderColor: "border",
      background: "background",
      titleH: 28,
      titleProps: { role: "toolwin", tool: "note", noteId },
      bodyContent: { mod: "orrery", props: { role: "notes", noteId, autoFocus: Boolean(opts.autoFocus) } },
      winKind: "note",
      targetId: noteId,
      winKey: overlayKey,
      width,
      height,
    }),
  });

  if (overlayId) {
    openNotes[noteId] = {
      overlayId,
      key: overlayKey,
      width: worldW,
      height: worldH,
      screenW: width,
      screenH: height,
      baseW,
      baseH,
      scale,
      x,
      y,
      wx,
      wy,
      zOrder,
      uiZoom: getUiZoom(),
      minimized: false,
      suspended: false,
    };
    setShared(OPEN_NOTES_KEY, openNotes);
  } else if (prev?.overlayId) {
    openNotes[noteId] = { ...prev, overlayId: "", zOrder, suspended: !prev.minimized };
    setShared(OPEN_NOTES_KEY, openNotes);
  }
  if (!opts.skipMenuRaise) {
    ensureMenuButtonOnTop(w, h);
  }
  return overlayId;
}

export function minimizeNoteWindow(noteId, overlayId = null) {
  if (!noteId) return;
  const openNotes = readOpenNotes();
  const prev = openNotes[noteId] || null;
  const idToClose = overlayId || prev?.overlayId || null;
  if (idToClose) {
    try {
      closeOverlay(idToClose);
    } catch (_err) {
      // Ignore already-closed overlay
    }
  }
  openNotes[noteId] = {
    ...(prev || {}),
    overlayId: "",
    key: prev?.key || "",
    width: prev?.width || 440,
    height: prev?.height || 340,
    x: prev?.x ?? 240,
    y: prev?.y ?? 120,
    wx: prev?.wx ?? prev?.x ?? 240,
    wy: prev?.wy ?? prev?.y ?? 120,
    minimized: true,
    suspended: false,
  };
  setShared(OPEN_NOTES_KEY, openNotes);
}

export function closeNoteWindow(noteId, overlayId = null) {
  if (!noteId) return;
  const raw = shared(OPEN_NOTES_KEY);
  const openNotes = raw && typeof raw === "object" && !Array.isArray(raw) ? { ...raw } : {};
  const entry = normalizeNoteWinEntry(openNotes[noteId]);
  const idToClose = overlayId || entry?.overlayId || null;
  if (idToClose) {
    try {
      closeOverlay(idToClose);
    } catch (_err) {
      // Ignore already-closed overlay
    }
  }
  if (noteId in openNotes) {
    delete openNotes[noteId];
    setShared(OPEN_NOTES_KEY, openNotes);
  }
}

export function closeAllNoteWindows() {
  const openNotes = readOpenNotes();
  const entries = Object.entries(openNotes);
  if (entries.length === 0) return;
  for (const [, entry] of entries) {
    if (entry?.overlayId) {
      try {
        closeOverlay(entry.overlayId);
      } catch (_err) {
        // Ignore already-closed overlay
      }
    }
  }
  setShared(OPEN_NOTES_KEY, {});
}

export function toggleNoteWindow(noteId, vpW, vpH) {
  if (!noteId) return false;
  const openNotes = readOpenNotes();
  if (isNoteVisible(noteId, openNotes)) {
    minimizeNoteWindow(noteId, openNotes[noteId].overlayId);
    return false;
  }
  openNoteWindow(noteId, { vpW, vpH });
  return true;
}

export function dropNoteAtWorld(worldX, worldY, { vpW, vpH, screenX, screenY } = {}) {
  const vp = getViewportDims();
  const w = Math.max(640, Math.round(vpW || vp.w || 1600));
  const h = Math.max(420, Math.round(vpH || vp.h || 1000));
  const cam = readCamera();
  const z = cam.zoom || 1.0;
  const created = createNoteObject({ x: worldX, y: worldY, text: "" });
  const nearX = typeof screenX === "number" ? screenX : Math.round(worldX * z + (cam.camX || 0));
  const nearY = typeof screenY === "number" ? screenY : Math.round(worldY * z + (cam.camY || 0));
  openNoteWindow(created.id, {
    vpW: w,
    vpH: h,
    cam,
    wx: Math.round(worldX + 24),
    wy: Math.round(worldY - 18),
    nearX,
    nearY,
    forceNear: true,
    autoFocus: true,
    noZoomGlide: true,
  });
  if (z < LIVE_ZOOM_MIN || !readOpenNotes()[created.id]?.overlayId) {
    dispatchCosmosAction({ type: "focus-world-window", kind: "note", id: created.id });
  }
  return created;
}

export function dropNoteInView(vpW, vpH, camX = 0, camY = 0, zoom = 1.0) {
  const vp = getViewportDims();
  const w = Math.max(640, Math.round(vpW || vp.w || 1600));
  const h = Math.max(420, Math.round(vpH || vp.h || 1000));
  const z = typeof zoom === "number" && zoom > 0 ? zoom : 1.0;
  const existing = readNotesList();
  const idx = existing.length;
  const screenX = Math.max(84, Math.min(w - 220, Math.round(w * 0.24) + (idx % 5) * 42));
  const screenY = Math.max(84, Math.min(h - 180, Math.round(h * 0.22) + (idx % 4) * 34));
  const worldX = Math.round((screenX - (camX || 0)) / z);
  const worldY = Math.round((screenY - (camY || 0)) / z);
  return dropNoteAtWorld(worldX, worldY, { vpW: w, vpH: h, screenX, screenY });
}

export function openOrCreateNoteInView(vpW, vpH, camX = null, camY = null) {
  const openNotes = readOpenNotes();
  const visible = Object.entries(openNotes).filter(
    ([, entry]) => entry && !entry.minimized && entry.overlayId
  );
  if (visible.length > 0) {
    for (const [noteId, entry] of visible) {
      minimizeNoteWindow(noteId, entry.overlayId);
    }
    return false;
  }

  const cam = readCamera();
  const z = cam.zoom || 1.0;
  const cx = typeof camX === "number" && Number.isFinite(camX) ? camX : cam.camX || 0;
  const cy = typeof camY === "number" && Number.isFinite(camY) ? camY : cam.camY || 0;
  const list = readNotesList();
  if (list.length > 0) {
    const latest = [...list].sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))[0];
    openNoteWindow(latest.id, {
      vpW,
      vpH,
      nearX: Math.round(latest.x * z + cx),
      nearY: Math.round(latest.y * z + cy),
      noZoomGlide: true,
    });
    if (z < LIVE_ZOOM_MIN || !readOpenNotes()[latest.id]?.overlayId) {
      dispatchCosmosAction({ type: "focus-world-window", kind: "note", id: latest.id });
    }
    return true;
  }

  dropNoteInView(vpW, vpH, cx, cy, z);
  return true;
}

export function toggleToolSurface(kind, vpW, vpH) {
  if (kind === "notes") {
    openOrCreateNoteInView(vpW, vpH);
    return;
  }
  const tool = normalizeToolKind(kind);
  if (isFocusMode() && (tool === "files" || tool === "changes")) {
    toggleSideDrawer(tool === "changes" ? "side-changes" : "side-files");
    return;
  }
  const tools = readOpenTools();
  if (isToolVisible(tool, tools)) {
    closeToolWindow(tool, tools[tool].overlayId);
  } else {
    openToolWindow(tool, vpW, vpH);
  }
}

export function applyWindowResize(winKind, targetId, winX, winY, width, height, targetOverlayId = null) {
  const vp = getViewportDims();
  const cam = readCamera();
  const z = cam.zoom || 1.0;
  const worldPos = screenToWorld(winX, winY, { camX: cam.camX, camY: cam.camY, zoom: z });
  const worldW = Math.max(260, Math.round(width / z));
  const worldH = Math.max(180, Math.round(height / z));

  if (winKind === "note") {
    return openNoteWindow(targetId, {
      vpW: vp.w,
      vpH: vp.h,
      cam,
      x: winX,
      y: winY,
      width,
      height,
      wx: worldPos.x,
      wy: worldPos.y,
      worldW,
      worldH,
      scale: 1.0,
      resetBase: true,
      overlayId: targetOverlayId,
    });
  }
  if (winKind === "tool") {
    return openToolWindow(targetId, vp.w, vp.h, {
      cam,
      x: winX,
      y: winY,
      width,
      height,
      wx: worldPos.x,
      wy: worldPos.y,
      worldW,
      worldH,
      scale: 1.0,
      resetBase: true,
      forceMove: true,
      overlayId: targetOverlayId,
    });
  }
  return openTerminalWindowDirect(targetId, {
    vpW: vp.w,
    vpH: vp.h,
    cam,
    tile: "custom",
    x: winX,
    y: winY,
    width,
    height,
    wx: worldPos.x,
    wy: worldPos.y,
    worldW,
    worldH,
    scale: 1.0,
    resetBase: true,
    forceMove: true,
    overlayId: targetOverlayId,
  });
}

export function applyWindowMove(winKind, targetId, screenX, screenY, width, height, targetOverlayId = null, opts = {}) {
  const vp = getViewportDims();
  const cam = readCamera();
  const z = cam.zoom || 1.0;
  const worldPos = screenToWorld(screenX, screenY, { camX: cam.camX, camY: cam.camY, zoom: z });
  const snapped = Boolean(opts?.snapped);
  const snapWorldW = snapped && typeof width === "number" ? Math.max(220, Math.round(width / z)) : null;
  const snapWorldH = snapped && typeof height === "number" ? Math.max(140, Math.round(height / z)) : null;

  if (winKind === "note") {
    const prev = readOpenNotes()[targetId];
    if (!prev || prev.minimized) return null;
    return openNoteWindow(targetId, {
      vpW: vp.w,
      vpH: vp.h,
      cam,
      x: screenX,
      y: screenY,
      width: width || Math.max(200, Math.round((prev.width || 440) * z)),
      height: height || Math.max(130, Math.round((prev.height || 340) * z)),
      wx: worldPos.x,
      wy: worldPos.y,
      worldW: snapWorldW ?? prev.width,
      worldH: snapWorldH ?? prev.height,
      baseW: snapped ? snapWorldW : prev.baseW,
      baseH: snapped ? snapWorldH : prev.baseH,
      scale: snapped ? 1.0 : prev.scale,
      resetBase: snapped,
      overlayId: targetOverlayId,
    });
  }
  if (winKind === "tool") {
    const prev = readOpenTools()[normalizeToolKind(targetId)];
    if (!prev || prev.minimized) return null;
    return openToolWindow(targetId, vp.w, vp.h, {
      cam,
      x: screenX,
      y: screenY,
      width: width || Math.max(220, Math.round((prev.width || 440) * z)),
      height: height || Math.max(140, Math.round((prev.height || 600) * z)),
      wx: worldPos.x,
      wy: worldPos.y,
      worldW: snapWorldW ?? prev.width,
      worldH: snapWorldH ?? prev.height,
      baseW: snapped ? snapWorldW : prev.baseW,
      baseH: snapped ? snapWorldH : prev.baseH,
      scale: snapped ? 1.0 : prev.scale,
      resetBase: snapped,
      forceMove: true,
      overlayId: targetOverlayId,
    });
  }
  const prev = readOpenWins()[targetId];
  if (!prev) return null;
  return openTerminalWindowDirect(targetId, {
    vpW: vp.w,
    vpH: vp.h,
    cam,
    tile: opts?.tileMode || "custom",
    x: screenX,
    y: screenY,
    width: width || Math.max(220, Math.round((prev.width || 800) * z)),
    height: height || Math.max(140, Math.round((prev.height || 600) * z)),
    wx: worldPos.x,
    wy: worldPos.y,
    worldW: snapWorldW ?? prev.width,
    worldH: snapWorldH ?? prev.height,
    baseW: snapped ? snapWorldW : prev.baseW,
    baseH: snapped ? snapWorldH : prev.baseH,
    scale: snapped ? 1.0 : prev.scale,
    resetBase: snapped,
    forceMove: true,
    overlayId: targetOverlayId,
  });
}

// --- Spatial Infinite World: Suspend, Viewport Normalization, Camera Sync, World-Card Drag & Scaling ---

export function hasAnyLiveOverlay() {
  for (const rec of Object.values(readOpenWins())) {
    if (rec?.overlayId) return true;
  }
  for (const rec of Object.values(readOpenTools())) {
    if (rec?.overlayId && !rec.minimized) return true;
  }
  for (const rec of Object.values(readOpenNotes())) {
    if (rec?.overlayId && !rec.minimized) return true;
  }
  return false;
}

export function suspendAllLiveOverlays() {
  if (!hasAnyLiveOverlay()) return false;

  // Capture whichever live terminal the user was last focused in BEFORE closing overlays
  // (closing overlays can cause Herdr to shift focus or clear focused().terminal).
  syncFocusedTerminalZOrder();

  const openWins = readOpenWins();
  const openTools = readOpenTools();
  const openNotes = readOpenNotes();

  // Close overlays from lowest zOrder to highest so Herdr never shifts focus onto a
  // background terminal while the active top window is being suspended.
  const toClose = [];
  for (const [addr, rec] of Object.entries(openWins)) {
    if (rec?.overlayId) {
      toClose.push({ kind: "terminal", id: addr, overlayId: rec.overlayId, zOrder: rec.zOrder || 0 });
    }
  }
  for (const [kind, rec] of Object.entries(openTools)) {
    if (rec?.overlayId && !rec.minimized) {
      toClose.push({ kind: "tool", id: kind, overlayId: rec.overlayId, zOrder: rec.zOrder || 0 });
    }
  }
  for (const [noteId, rec] of Object.entries(openNotes)) {
    if (rec?.overlayId && !rec.minimized) {
      toClose.push({ kind: "note", id: noteId, overlayId: rec.overlayId, zOrder: rec.zOrder || 0 });
    }
  }
  toClose.sort(compareWindowZOrder);

  let winsChanged = false;
  let toolsChanged = false;
  let notesChanged = false;
  for (const item of toClose) {
    try {
      closeOverlay(item.overlayId);
    } catch (_err) {
      // Ignore already-closed overlay
    }
    if (item.kind === "terminal" && openWins[item.id]) {
      openWins[item.id] = { ...openWins[item.id], overlayId: "", suspended: true };
      winsChanged = true;
    } else if (item.kind === "tool" && openTools[item.id]) {
      openTools[item.id] = { ...openTools[item.id], overlayId: "", suspended: true };
      toolsChanged = true;
    } else if (item.kind === "note" && openNotes[item.id]) {
      openNotes[item.id] = { ...openNotes[item.id], overlayId: "", suspended: true };
      notesChanged = true;
    }
  }

  let anyChanged = false;
  if (winsChanged) {
    setShared(OPEN_WINS_KEY, openWins);
    anyChanged = true;
  }
  if (toolsChanged) {
    setShared(OPEN_TOOLS_KEY, openTools);
    anyChanged = true;
  }
  if (notesChanged) {
    setShared(OPEN_NOTES_KEY, openNotes);
    anyChanged = true;
  }
  return anyChanged;
}

// Normalize oversized persisted windows (e.g. moving from an external monitor to a smaller laptop)
// so live overlays and canvas cards ALWAYS agree on exact dimensions with zero jump.
export function reconcileWindowsToViewport(vpW, vpH) {
  const w = Math.max(480, Math.round(vpW || getViewportDims().w || 1600));
  const h = Math.max(320, Math.round(vpH || getViewportDims().h || 1000));
  const topM = getTopSafeMargin();
  const maxWinW = Math.max(240, w - 12);
  const maxWinH = Math.max(160, h - topM - 8);

  const normalizeMap = (map, key, minW, minH) => {
    let changed = false;
    for (const [id, rec] of Object.entries(map)) {
      if (!rec) continue;
      const nextW = Math.max(minW, Math.min(maxWinW, rec.width || minW));
      const nextH = Math.max(minH, Math.min(maxWinH, rec.height || minH));
      if (nextW !== rec.width || nextH !== rec.height) {
        map[id] = {
          ...rec,
          width: nextW,
          height: nextH,
          screenW: nextW,
          screenH: nextH,
          baseW: Math.min(rec.baseW || nextW, maxWinW),
          baseH: Math.min(rec.baseH || nextH, maxWinH),
        };
        changed = true;
      }
    }
    if (changed) setShared(key, map);
  };

  normalizeMap(readOpenWins(), OPEN_WINS_KEY, 220, 140);
  normalizeMap(readOpenTools(), OPEN_TOOLS_KEY, 220, 140);
  normalizeMap(readOpenNotes(), OPEN_NOTES_KEY, 200, 130);
}

// Strict safe-viewport check matching Herdr's overlay bounds so live overlays ONLY mount
// at their exact projected `(sx, sy)` with zero clamping jump or world-coordinate drift!
function fitsCleanlyInView(sx, sy, sw, sh, vpW, vpH) {
  const topM = getTopSafeMargin();
  return sx >= 4 && sy >= topM && sx + sw <= vpW - 4 && sy + sh <= vpH - 4;
}

export function syncLiveOverlaysToCamera(cam, vpW, vpH, opts = {}) {
  if (isFocusMode()) return;
  const vp = getViewportDims();
  const w = Math.max(480, Math.round(vpW || vp.w || 1600));
  const h = Math.max(320, Math.round(vpH || vp.h || 1000));
  const c = writeCamera(cam?.camX ?? 0, cam?.camY ?? 0, cam?.zoom ?? 1.0);
  const z = c.zoom || 1.0;

  // Materialize native 1:1 Herdr overlays ONLY at 100% zoom (z >= LIVE_ZOOM_MIN).
  // Below 100%, windows stay spatially coherent float-scaled World Windows on the canvas
  // (zero SIGWINCH, zero font explosion, zero reflow).
  if (z < LIVE_ZOOM_MIN) {
    suspendAllLiveOverlays();
    return;
  }

  syncFocusedTerminalZOrder();
  if (opts.focusTerminal) {
    bringWindowToFront("terminal", opts.focusTerminal);
  } else if (opts.focusTool) {
    bringWindowToFront("tool", opts.focusTool);
  } else if (opts.focusNote) {
    bringWindowToFront("note", opts.focusNote);
  }

  reconcileWindowsToViewport(w, h);

  const curUiZoom = getUiZoom();
  const topM = getTopSafeMargin();
  const maxWinW = Math.max(220, w - 12);
  const maxWinH = Math.max(140, h - topM - 8);
  const forceRaise = typeof opts.forceRaise === "string" ? opts.forceRaise : "";

  const openWins = pruneOpenWindows();
  const openTools = readOpenTools();
  const openNotes = readOpenNotes();

  const candidates = [];
  const pushCandidate = (kind, id, rec, minW, minH) => {
    const sx = Math.round(rec.wx * z + c.camX);
    const sy = Math.round(rec.wy * z + c.camY);
    const sw = Math.min(maxWinW, Math.max(minW, Math.round(rec.width * z)));
    const sh = Math.min(maxWinH, Math.max(minH, Math.round(rec.height * z)));
    const fits = fitsCleanlyInView(sx, sy, sw, sh, w, h);
    const targetX = Math.max(4, Math.min(Math.max(4, w - sw - 4), sx));
    const targetY = Math.max(topM, Math.min(Math.max(topM, h - sh - 4), sy));
    const forced = forceRaise === `${kind}:${id}`;
    const alreadySame =
      !forced &&
      Boolean(rec.overlayId) &&
      !rec.suspended &&
      Math.abs((rec.uiZoom ?? 1.0) - curUiZoom) < 0.005 &&
      Math.abs((rec.x ?? -9999) - targetX) <= 1 &&
      Math.abs((rec.y ?? -9999) - targetY) <= 1 &&
      Math.abs((rec.screenW ?? rec.width) - sw) <= 1 &&
      Math.abs((rec.screenH ?? rec.height) - sh) <= 1;
    candidates.push({
      kind,
      id,
      rec,
      zOrder: rec.zOrder || 0,
      sx,
      sy,
      sw,
      sh,
      targetX,
      targetY,
      fits,
      alreadySame,
      hasOverlay: Boolean(rec.overlayId),
    });
  };

  for (const [addr, rec] of Object.entries(openWins)) {
    if (rec) pushCandidate("terminal", addr, rec, 220, 140);
  }
  for (const [kind, rec] of Object.entries(openTools)) {
    if (rec && !rec.minimized) pushCandidate("tool", kind, rec, 220, 140);
  }
  for (const [noteId, rec] of Object.entries(openNotes)) {
    if (rec && !rec.minimized) pushCandidate("note", noteId, rec, 200, 130);
  }

  const planned = planLiveOverlaySync(candidates);

  // 1. Suspend all windows that either don't fit cleanly or are occluded by a higher-z canvas card.
  const suspendedTermAddrs = [];
  const suspendedTools = [];
  const suspendedNotes = [];
  for (const item of planned) {
    if (item.action !== "suspend") continue;
    try {
      closeOverlay(item.rec.overlayId);
    } catch (_err) {
      // Ignore already-closed overlay
    }
    if (item.kind === "terminal") suspendedTermAddrs.push(item.id);
    else if (item.kind === "tool") suspendedTools.push(item.id);
    else if (item.kind === "note") suspendedNotes.push(item.id);
  }
  if (suspendedTermAddrs.length > 0) {
    const latest = readOpenWins();
    for (const addr of suspendedTermAddrs) {
      if (latest[addr]) latest[addr] = { ...latest[addr], overlayId: "", suspended: true };
    }
    setShared(OPEN_WINS_KEY, latest);
  }
  if (suspendedTools.length > 0) {
    const latest = readOpenTools();
    for (const kind of suspendedTools) {
      if (latest[kind]) latest[kind] = { ...latest[kind], overlayId: "", suspended: true };
    }
    setShared(OPEN_TOOLS_KEY, latest);
  }
  if (suspendedNotes.length > 0) {
    const latest = readOpenNotes();
    for (const noteId of suspendedNotes) {
      if (latest[noteId]) latest[noteId] = { ...latest[noteId], overlayId: "", suspended: true };
    }
    setShared(OPEN_NOTES_KEY, latest);
  }

  // 2. Mount/remount live overlays in exact ascending persistent zOrder across ALL window types.
  let topMountedTerm = null;
  let topMountedTermIdx = -1;
  for (let i = 0; i < planned.length; i++) {
    const it = planned[i];
    if (it.shouldMount && it.kind === "terminal") {
      topMountedTerm = it;
      topMountedTermIdx = i;
    }
  }
  const desiredFocusIdx = opts.focusTerminal
    ? planned.findIndex((it) => it.shouldMount && it.kind === "terminal" && it.id === opts.focusTerminal)
    : topMountedTermIdx;
  const focusTarget = desiredFocusIdx >= 0 ? planned[desiredFocusIdx] : null;

  let mountedAny = false;
  for (const item of planned) {
    if (item.action !== "mount") continue;
    const rec = item.rec;
    if (item.kind === "terminal") {
      openTerminalWindowDirect(item.id, {
        vpW: w,
        vpH: h,
        cam: c,
        x: item.targetX,
        y: item.targetY,
        width: item.sw,
        height: item.sh,
        wx: rec.wx,
        wy: rec.wy,
        worldW: rec.width,
        worldH: rec.height,
        baseW: rec.baseW,
        baseH: rec.baseH,
        scale: rec.scale,
        preserveWorld: true,
        preserveZ: true,
        zOrder: item.zOrder,
        forceMove: true,
        skipFocus: true,
        skipMenuRaise: true,
        isFocused: Boolean(focusTarget && focusTarget.id === item.id),
      });
      mountedAny = true;
    } else if (item.kind === "tool") {
      openToolWindow(item.id, w, h, {
        cam: c,
        x: item.targetX,
        y: item.targetY,
        width: item.sw,
        height: item.sh,
        wx: rec.wx,
        wy: rec.wy,
        worldW: rec.width,
        worldH: rec.height,
        baseW: rec.baseW,
        baseH: rec.baseH,
        scale: rec.scale,
        preserveWorld: true,
        preserveZ: true,
        zOrder: item.zOrder,
        skipMenuRaise: true,
      });
      mountedAny = true;
    } else if (item.kind === "note") {
      openNoteWindow(item.id, {
        vpW: w,
        vpH: h,
        cam: c,
        x: item.targetX,
        y: item.targetY,
        width: item.sw,
        height: item.sh,
        wx: rec.wx,
        wy: rec.wy,
        worldW: rec.width,
        worldH: rec.height,
        baseW: rec.baseW,
        baseH: rec.baseH,
        scale: rec.scale,
        preserveWorld: true,
        preserveZ: true,
        zOrder: item.zOrder,
        autoFocus: Boolean(opts.focusNote && opts.focusNote === item.id),
        skipMenuRaise: true,
      });
      mountedAny = true;
    }
  }

  if (mountedAny) {
    if (focusTarget && readOpenWins()[focusTarget.id]?.overlayId) {
      // Only call `pane.focus` when no higher-z live Tool/Note overlaps this terminal
      // so focusing never pulls a lower-z terminal in front of a higher-z Note/Tool!
      let occludedByHigherLive = false;
      if (!opts.focusTerminal) {
        for (let i = desiredFocusIdx + 1; i < planned.length; i++) {
          const higher = planned[i];
          if (higher.shouldMount && rectsOverlap(focusTarget.rect, higher.rect)) {
            occludedByHigherLive = true;
            break;
          }
        }
      }
      if (!occludedByHigherLive) {
        recordLastFocusedZTerm(focusTarget.id);
        run("pane.focus", { terminal: focusTarget.id });
      }
    }
    ensureMenuButtonOnTop(w, h);
  }
}

export function moveWorldWindowCoords(winKind, targetId, wx, wy) {
  const b = getWorldBounds();
  if (winKind === "terminal" && targetId) {
    const wins = readOpenWins();
    const rec = wins[targetId];
    if (!rec) return;
    const rx = Math.max(b.minX + 16, Math.min(b.maxX - Math.min(rec.width || 400, 260), Math.round(wx)));
    const ry = Math.max(b.minY + 16, Math.min(b.maxY - Math.min(rec.height || 240, 160), Math.round(wy)));
    wins[targetId] = { ...rec, wx: rx, wy: ry };
    setShared(OPEN_WINS_KEY, wins);
  } else if (winKind === "tool" && targetId) {
    const tool = normalizeToolKind(targetId);
    const tools = readOpenTools();
    const rec = tools[tool];
    if (!rec) return;
    const rx = Math.max(b.minX + 16, Math.min(b.maxX - Math.min(rec.width || 400, 220), Math.round(wx)));
    const ry = Math.max(b.minY + 16, Math.min(b.maxY - Math.min(rec.height || 240, 140), Math.round(wy)));
    tools[tool] = { ...rec, wx: rx, wy: ry };
    setShared(OPEN_TOOLS_KEY, tools);
  } else if (winKind === "note" && targetId) {
    const notes = readOpenNotes();
    const rec = notes[targetId];
    if (!rec) return;
    const rx = Math.max(b.minX + 16, Math.min(b.maxX - Math.min(rec.width || 360, 200), Math.round(wx)));
    const ry = Math.max(b.minY + 16, Math.min(b.maxY - Math.min(rec.height || 200, 120), Math.round(wy)));
    notes[targetId] = { ...rec, wx: rx, wy: ry };
    setShared(OPEN_NOTES_KEY, notes);
  }
}

// --- Mode Switching ---

export function enterFocusMode(terminalAddr = null) {
  closeLauncherPopup(false);
  closeContextPopup();
  closeMenuButton();
  // Suspend overlays cleanly instead of wiping OPEN_WINS/OPEN_TOOLS/OPEN_NOTES so returning
  // to Cosmos Mode restores every floating window's exact position, size, and z-order!
  suspendAllLiveOverlays();
  run("layout.select", { stack: "root", child: "focus" });
  if (terminalAddr) {
    const isAg = (agents() || []).some((a) => a.address === terminalAddr);
    if (isAg) {
      run("agent.focus", { terminal: terminalAddr });
    } else {
      run("pane.focus", { terminal: terminalAddr });
    }
  }
}

export function enterCosmosMode() {
  run("layout.select", { stack: "root", child: "cosmos" });
  dispatchCosmosAction({ type: "restore-cosmos" });
}

export function toggleMode() {
  if (isFocusMode()) {
    enterCosmosMode();
  } else {
    enterFocusMode();
  }
}

// --- Terminal & Space Resolution, Explicit Spawning & Description Helpers ---

export function spaceDisplayName(sp) {
  if (!sp) return "space";
  const base = sp.name || "space";
  return sp.machine ? `${sp.machine}:${base}` : base;
}

export function shortFolder(folder) {
  if (!folder || typeof folder !== "string") return "";
  const normalized = folder.replace(/\\/g, "/");
  const isHome = /^\/(home|Users)\/[^/]+/i.test(normalized) || /^[A-Za-z]:\/Users\/[^/]+/i.test(normalized);
  const cleaned = normalized
    .replace(/^\/home\/[^/]+/, "~")
    .replace(/^\/Users\/[^/]+/, "~")
    .replace(/^[A-Za-z]:\/Users\/[^/]+/i, "~");
  if (cleaned.length <= 36) return cleaned;
  const parts = cleaned.split("/").filter(Boolean);
  if (parts.length <= 2) return cleaned;
  return `${isHome ? "~" : "…"}/${parts.slice(-2).join("/")}`;
}

export function describeTab(sp, tab, allAgents = null, allTerms = null) {
  const agList = Array.isArray(allAgents) ? allAgents : agents() || [];
  const tmList = Array.isArray(allTerms) ? allTerms : terminals() || [];
  const paneMatch = tab?.id ? (panes() || []).find((p) => p?.terminal && p.tab === tab.id) || null : null;

  const ag = tab?.id ? agList.find((a) => a?.tab === tab.id) || null : null;
  const term =
    (paneMatch?.terminal && tmList.find((tm) => tm?.address === paneMatch.terminal)) ||
    (tab?.id
      ? tmList.find((tm) => tm?.address && !tm.parent && terminalMatchesTab(tm, sp, tab)) ||
        tmList.find((tm) => tm?.address && terminalMatchesTab(tm, sp, tab)) ||
        null
      : null);

  const progName = ag
    ? agentName(ag)
    : term
      ? cleanAgentName(term.program?.name || term.name || "shell")
      : paneMatch?.program?.name
        ? cleanAgentName(paneMatch.program.name)
        : tab?.named && tab.name
          ? tab.name
          : "Terminal";

  let label = progName;
  if (tab?.named && tab.name && tab.name.toLowerCase() !== progName.toLowerCase()) {
    label = `${tab.name} · ${progName}`;
  } else if (tab?.index) {
    label = `${tab.index}. ${progName}`;
  }

  return {
    label,
    program: progName,
    status: ag?.status || tab?.status || term?.status || "idle",
    address: ag?.address || paneMatch?.terminal || term?.address || null,
    agent: ag,
    term,
  };
}

export function tabTooltip(sp, tab, allAgents = null, allTerms = null) {
  const desc = describeTab(sp, tab, allAgents, allTerms);
  const spName = spaceDisplayName(sp);
  const st = desc.status && desc.status !== "idle" ? ` · ${desc.status}` : "";
  const idxPart = tab?.named && tab.name ? tab.name : `Tab ${tab?.index || 1}`;
  return `${idxPart}: ${desc.program}${st}\nSpace: ${spName} · click to open`;
}

function stripMachinePrefix(id) {
  if (typeof id !== "string") return "";
  const slash = id.indexOf("/");
  return slash >= 0 ? id.slice(slash + 1) : id;
}

function terminalMachineOf(addr) {
  if (typeof addr !== "string") return "";
  const slash = addr.indexOf("/");
  return slash >= 0 ? addr.slice(0, slash) : "";
}

function terminalMatchesSpace(tm, sp) {
  if (!tm?.address || !sp?.id) return false;
  if (tm.space === sp.id) return true;
  const spMachine = sp.machine || "";
  if (terminalMachineOf(tm.address) !== spMachine) return false;
  const labelSp = tm.labels?.["herdr.space"];
  return Boolean(labelSp && labelSp === stripMachinePrefix(sp.id));
}

function terminalMatchesTab(tm, sp, tab) {
  if (!tm?.address || !tab?.id) return false;
  if (tm.tab === tab.id) return true;
  const spMachine = sp?.machine || terminalMachineOf(tab.id);
  if (terminalMachineOf(tm.address) !== spMachine) return false;
  const labelTab = tm.labels?.["herdr.tab"];
  return Boolean(labelTab && labelTab === stripMachinePrefix(tab.id));
}

function worldHintNearSpace(spaceId) {
  if (!spaceId) return null;
  const pos = readSpacePositions()[spaceId];
  if (pos && typeof pos.x === "number" && typeof pos.y === "number") {
    return { wx: Math.round(pos.x + 170), wy: Math.round(pos.y - 180) };
  }
  return null;
}

export function spawnTerminalInSpace(cx, spaceId, opts = {}) {
  const allSpaces = spaces() || [];
  const resolvedSpaceId =
    (spaceId && allSpaces.some((s) => s.id === spaceId) ? spaceId : null) ||
    allSpaces.find((s) => s.active)?.id ||
    allSpaces[0]?.id ||
    "";

  const beforeAddrs = new Set((terminals() || []).map((tm) => tm?.address).filter(Boolean));
  const beforePanes = new Set((panes() || []).map((pn) => pn?.terminal).filter(Boolean));

  if (resolvedSpaceId) {
    const targetSp = allSpaces.find((s) => s.id === resolvedSpaceId);
    if (targetSp && !targetSp.active) {
      run("space.select", { id: resolvedSpaceId });
    }
  }

  const args = {};
  if (resolvedSpaceId) args.space = resolvedSpaceId;
  if (opts.argv) args.argv = opts.argv;
  if (opts.name) args.name = opts.name;
  if (opts.folder) args.folder = opts.folder;
  if (opts.task) args.task = opts.task;
  run("tab.new", args);

  if (isFocusMode() || !cx?.spawn) return;
  const vp = getViewportDims();
  const vpW = opts.vpW || vp.w;
  const vpH = opts.vpH || vp.h;

  cx.spawn(async (asyncCx) => {
    for (let i = 0; i < 24; i++) {
      await asyncCx.sleep(130);
      if (isFocusMode()) return;
      const targetSp = (spaces() || []).find((s) => s.id === resolvedSpaceId) || null;
      const tabIds = new Set((targetSp?.tabs || []).map((tb) => tb.id));
      const freshPane =
        tabIds.size > 0
          ? (panes() || []).find((pn) => pn?.terminal && !beforePanes.has(pn.terminal) && tabIds.has(pn.tab))
          : null;
      const terms = terminals() || [];
      const exactTerm =
        targetSp &&
        terms.find((tm) => tm?.address && !beforeAddrs.has(tm.address) && !tm.parent && terminalMatchesSpace(tm, targetSp));
      const addr = freshPane?.terminal || exactTerm?.address || null;
      if (addr) {
        if (typeof opts.customName === "string" && opts.customName.trim()) {
          setAgentCustomName(addr, opts.customName.trim(), { skipTabRename: true, cx: asyncCx });
        }
        const hint = worldHintNearSpace(resolvedSpaceId);
        openOrFocusWorldTerminal(addr, vpW, vpH, hint);
        asyncCx.notify();
        return;
      }
    }
    if (isFocusMode()) return;
    const targetSp = (spaces() || []).find((s) => s.id === resolvedSpaceId);
    const spTerm = targetSp && findTerminalForSpace(targetSp);
    if (spTerm) {
      const hint = worldHintNearSpace(resolvedSpaceId);
      openOrFocusWorldTerminal(spTerm, vpW, vpH, hint);
      asyncCx.notify();
    }
  });
}

export function spawnNewSpace(cx, opts = {}) {
  const beforeAddrs = new Set((terminals() || []).map((tm) => tm?.address).filter(Boolean));
  const beforePanes = new Set((panes() || []).map((pn) => pn?.terminal).filter(Boolean));
  const beforeSpaces = new Set((spaces() || []).map((sp) => sp?.id).filter(Boolean));

  const args = {};
  if (opts.folder) args.folder = opts.folder;
  if (typeof opts.machine === "string") args.machine = opts.machine;
  if (opts.name) args.name = opts.name;
  if (opts.argv) args.argv = opts.argv;
  if (opts.tab) args.tab = opts.tab;
  if (opts.task) args.task = opts.task;
  run("space.new", args);

  if (isFocusMode() || !cx?.spawn) return;
  const vp = getViewportDims();
  const vpW = opts.vpW || vp.w;
  const vpH = opts.vpH || vp.h;
  const expectedMachine = typeof opts.machine === "string" ? opts.machine : null;

  cx.spawn(async (asyncCx) => {
    let placedSpaceId = "";
    for (let i = 0; i < 28; i++) {
      await asyncCx.sleep(130);
      if (isFocusMode()) return;
      const curSpaces = spaces() || [];
      const newSpace =
        curSpaces.find(
          (sp) =>
            sp?.id &&
            !beforeSpaces.has(sp.id) &&
            (expectedMachine === null || (sp.machine || "") === expectedMachine)
        ) || null;
      if (
        newSpace &&
        !placedSpaceId &&
        opts.atWorld &&
        typeof opts.atWorld.x === "number" &&
        typeof opts.atWorld.y === "number"
      ) {
        placedSpaceId = newSpace.id;
        setSpaceWorldPos(newSpace.id, opts.atWorld.x, opts.atWorld.y);
      }
      if (!newSpace) continue;

      const tabIds = new Set((newSpace.tabs || []).map((tb) => tb.id));
      const freshPane =
        tabIds.size > 0
          ? (panes() || []).find((pn) => pn?.terminal && !beforePanes.has(pn.terminal) && tabIds.has(pn.tab))
          : null;
      const terms = terminals() || [];
      const exactTerm = terms.find(
        (tm) => tm?.address && !beforeAddrs.has(tm.address) && !tm.parent && terminalMatchesSpace(tm, newSpace)
      );
      const addr = freshPane?.terminal || exactTerm?.address || findTerminalForSpace(newSpace);
      if (addr) {
        if (typeof opts.customName === "string" && opts.customName.trim()) {
          setAgentCustomName(addr, opts.customName.trim(), { skipTabRename: true, cx: asyncCx });
        }
        const openOpts = { vpW, vpH };
        if (opts.atWorld && typeof opts.atWorld.x === "number" && typeof opts.atWorld.y === "number") {
          openOpts.wx = Math.round(opts.atWorld.x + 170);
          openOpts.wy = Math.round(opts.atWorld.y - 180);
        }
        openTerminalWindow(addr, openOpts);
        asyncCx.notify();
        return;
      }
    }
  });
}

function openOrFocusWorldTerminal(addr, vpW, vpH, hint = null) {
  if (!addr || isFocusMode()) return;
  openTerminalWindow(addr, { vpW, vpH, ...(hint || {}), noZoomGlide: true });
  const rec = readOpenWins()[addr];
  const cam = readCamera();
  if (rec && ((cam.zoom || 1.0) < LIVE_ZOOM_MIN || rec.suspended || !rec.overlayId)) {
    dispatchCosmosAction({ type: "focus-world-window", kind: "terminal", id: addr });
  }
}

export function openSpaceTerminalAsync(cx, sp, vpW, vpH) {
  if (!sp) return;
  const vp = getViewportDims();
  const w = vpW || vp.w;
  const h = vpH || vp.h;
  const hint = worldHintNearSpace(sp.id);
  if (!sp.active) run("space.select", { id: sp.id });
  if (isFocusMode()) return;
  const existing = findTerminalForSpace(sp);
  if (existing) {
    openOrFocusWorldTerminal(existing, w, h, hint);
    return;
  }
  if (!cx?.spawn) return;
  cx.spawn(async (asyncCx) => {
    await asyncCx.sleep(160);
    if (isFocusMode()) return;
    const updatedSp = (spaces() || []).find((s) => s.id === sp.id) || sp;
    const addr = findTerminalForSpace(updatedSp);
    if (addr) {
      openOrFocusWorldTerminal(addr, w, h, hint);
      asyncCx.notify();
    }
  });
}

export function openTabTerminalAsync(cx, sp, tab, vpW, vpH) {
  const vp = getViewportDims();
  const w = vpW || vp.w;
  const h = vpH || vp.h;
  const hint = worldHintNearSpace(sp?.id);
  if (sp && !sp.active) run("space.select", { id: sp.id });
  if (tab?.id) run("tab.select", { id: tab.id });
  if (isFocusMode()) return;
  const existing = findTerminalForTab(sp, tab);
  if (existing) {
    openOrFocusWorldTerminal(existing, w, h, hint);
    return;
  }
  if (!cx?.spawn) return;
  cx.spawn(async (asyncCx) => {
    await asyncCx.sleep(160);
    if (isFocusMode()) return;
    const freshSp = (sp?.id && (spaces() || []).find((s) => s.id === sp.id)) || sp;
    const freshTab = (tab?.id && (freshSp?.tabs || []).find((tb) => tb.id === tab.id)) || tab;
    const addr = findTerminalForTab(freshSp, freshTab);
    if (addr) {
      openOrFocusWorldTerminal(addr, w, h, hint);
      asyncCx.notify();
    }
  });
}

export function findTerminalForSpace(sp) {
  if (!sp) return null;
  const foc = focused();
  if (foc?.terminal && foc.space === sp.id) return foc.terminal;

  const allPanes = panes() || [];
  const tabs = Array.isArray(sp.tabs) ? sp.tabs : [];
  const activeTab = tabs.find((tb) => tb.active) ?? tabs[0];
  if (activeTab) {
    const activePane = allPanes.find((p) => p?.terminal && p.tab === activeTab.id);
    if (activePane) return activePane.terminal;
  }
  for (const tb of tabs) {
    const tbPane = allPanes.find((p) => p?.terminal && p.tab === tb.id);
    if (tbPane) return tbPane.terminal;
  }

  const spAgents = sortAgentsByUrgency((agents() || []).filter((a) => a.space === sp.id));
  if (spAgents.length > 0 && spAgents[0].address) return spAgents[0].address;

  const allTerms = terminals() || [];
  if (activeTab) {
    const tabTerm = allTerms.find((tm) => tm?.address && !tm.parent && terminalMatchesTab(tm, sp, activeTab));
    if (tabTerm) return tabTerm.address;
  }

  const spTerm = allTerms.find((tm) => tm?.address && !tm.parent && terminalMatchesSpace(tm, sp));
  if (spTerm) return spTerm.address;

  const anySpTerm = allTerms.find((tm) => tm?.address && terminalMatchesSpace(tm, sp));
  if (anySpTerm) return anySpTerm.address;

  return null;
}

export function findTerminalForTab(sp, tab) {
  if (!tab) return findTerminalForSpace(sp);
  const tabPane = (panes() || []).find((p) => p?.terminal && p.tab === tab.id);
  if (tabPane) return tabPane.terminal;

  const ag = (agents() || []).find((a) => a.tab === tab.id && a.address);
  if (ag) return ag.address;

  const allTerms = terminals() || [];
  const exact = allTerms.find((tm) => tm?.address && !tm.parent && terminalMatchesTab(tm, sp, tab));
  if (exact) return exact.address;

  const anyTabTerm = allTerms.find((tm) => tm?.address && terminalMatchesTab(tm, sp, tab));
  if (anyTabTerm) return anyTabTerm.address;

  return null;
}

export function findDefaultTerminal() {
  const foc = focused();
  if (foc?.terminal) return foc.terminal;

  const sorted = sortAgentsByUrgency(agents() || []);
  if (sorted.length > 0 && sorted[0].address) return sorted[0].address;

  const allSpaces = spaces() || [];
  const activeSp = allSpaces.find((sp) => sp.active) ?? allSpaces[0];
  const spAddr = findTerminalForSpace(activeSp);
  if (spAddr) return spAddr;

  const firstTerm =
    (terminals() || []).find((tm) => tm?.address && !tm.parent) || (terminals() || [])[0];
  if (firstTerm?.address) return firstTerm.address;

  const firstPane = (panes() || []).find((p) => p.terminal);
  return firstPane?.terminal || null;
}

// --- Clean Agent Names, Urgency Ordering, Sub-Agents & Elapsed Time ---

const KNOWN_AGENT_NAMES = {
  antigravity: "Antigravity",
  agy: "Antigravity",
  claude: "Claude",
  "claude-code": "Claude",
  codex: "Codex",
  opencode: "OpenCode",
  pi: "Pi",
  aider: "Aider",
  gemini: "Gemini",
  goose: "Goose",
  amp: "Amp",
  cursor: "Cursor",
  copilot: "Copilot",
};

export function cleanAgentName(raw) {
  if (!raw || typeof raw !== "string") return "Terminal";
  const trimmed = raw.trim();
  if (!trimmed) return "Terminal";
  const key = trimmed.toLowerCase();
  if (KNOWN_AGENT_NAMES[key]) return KNOWN_AGENT_NAMES[key];
  for (const [k, pretty] of Object.entries(KNOWN_AGENT_NAMES)) {
    if (key === k || key.startsWith(`${k} `) || key.startsWith(`${k}-`)) {
      return pretty;
    }
  }
  return trimmed;
}

export function agentProgramName(ag) {
  if (!ag) return "Agent";
  const raw = ag.program?.name || ag.app || ag.title || "Agent";
  return cleanAgentName(raw);
}

export function readAgentNames() {
  const raw = shared(AGENT_NAMES_KEY);
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out = {};
  for (const [addr, val] of Object.entries(raw)) {
    if (addr && typeof val === "string" && val.trim()) {
      out[addr] = val.trim();
    }
  }
  return out;
}

export function getCustomAgentName(addr) {
  if (!addr) return "";
  const local = readAgentNames()[addr];
  if (local) return local;
  const tm = (terminals() || []).find((x) => x?.address === addr);
  const lbl = typeof tm?.labels?.["orrery.name"] === "string" ? tm.labels["orrery.name"].trim() : "";
  return lbl;
}

export function getLastAgentKey() {
  const v = shared(LAST_AGENT_KEY);
  return typeof v === "string" ? v : "";
}

export function setLastAgentKey(key) {
  if (typeof key === "string" && key) {
    setShared(LAST_AGENT_KEY, key);
  }
}

export function setAgentCustomName(addr, name, opts = {}) {
  const trimmed = typeof name === "string" ? name.trim().slice(0, 40) : "";

  if (addr) {
    const map = readAgentNames();
    if (trimmed) {
      map[addr] = trimmed;
    } else {
      delete map[addr];
    }
    setShared(AGENT_NAMES_KEY, map);
  }

  // Sync with Herdr's native tab name when this terminal owns a single-pane tab
  if (!opts.skipTabRename) {
    const allPanes = panes() || [];
    const targetPane = addr ? allPanes.find((p) => p?.terminal === addr) || null : null;
    const targetTabId = opts.tabId || targetPane?.tab || (addr ? (agents() || []).find((a) => a.address === addr)?.tab : "") || "";
    if (targetTabId) {
      const siblingCount = allPanes.filter((p) => p?.tab === targetTabId).length;
      if (siblingCount <= 1) {
        run("tab.rename", { id: targetTabId, name: trimmed });
      }
    }
  }

  // Persist on the core terminal label so custom names sync across Linux/macOS Herdr clients
  if (addr && opts.syncLabel !== false) {
    const syncLabel = async () => {
      try {
        await hc(["label", addr, `orrery.name=${trimmed}`]);
      } catch (_err) {
        // Ignore transient core label error
      }
    };
    if (opts.cx?.spawn) {
      opts.cx.spawn(syncLabel);
    } else {
      syncLabel();
    }
  }

  return trimmed;
}

const CALLSIGN_POOL = [
  "vega",
  "lyra",
  "orion",
  "nova",
  "atlas",
  "kepler",
  "rigel",
  "cygnus",
  "draco",
  "polaris",
  "sirius",
  "altair",
  "deneb",
  "mira",
  "solis",
  "halley",
  "cassini",
  "voyager",
  "pioneer",
  "helios",
  "aurora",
  "zenith",
  "quasar",
  "pulsar",
];

export function suggestCallsign(programName = "", usedNames = null) {
  const used = usedNames instanceof Set ? usedNames : new Set();
  const candidates = CALLSIGN_POOL.filter((c) => !used.has(c));
  if (candidates.length > 0) {
    return candidates[Math.floor(Math.random() * candidates.length)];
  }
  const base = cleanAgentName(programName || "agent").toLowerCase().replace(/[^a-z0-9]+/g, "-") || "agent";
  for (let i = 2; i < 99; i++) {
    const next = `${base}-${i}`;
    if (!used.has(next)) return next;
  }
  return `${base}-${Math.floor(Math.random() * 90 + 10)}`;
}

export function agentName(ag, opts = {}) {
  if (!ag) return "Agent";
  const custom = ag.address ? getCustomAgentName(ag.address) : "";
  if (custom) return custom;

  const prog = agentProgramName(ag);
  const tabName = typeof ag.tab_name === "string" ? ag.tab_name.trim() : "";
  if (tabName && !/^\d+$/.test(tabName)) {
    const tab = opts.allSpaces ? findTabForAgent(ag, opts.allSpaces) : null;
    if (!tab || tab.named) {
      return tabName;
    }
  }
  return prog;
}

export function terminalDisplayName(addr, { ag = null, term = null, pane = null, allSpaces = null } = {}) {
  if (addr) {
    const custom = getCustomAgentName(addr);
    if (custom) return custom;
  }
  if (ag) return agentName(ag, { allSpaces });

  const tabId = pane?.tab || term?.tab || "";
  if (tabId) {
    const spList = allSpaces || spaces() || [];
    for (const sp of spList) {
      const tb = (sp?.tabs || []).find((x) => x?.id === tabId);
      if (tb?.named && typeof tb.name === "string" && tb.name.trim()) {
        return tb.name.trim();
      }
    }
  }
  return cleanAgentName(term?.program?.name || pane?.program?.name || term?.name || "shell");
}

export function openLaunchAgentDialog(opts = {}) {
  closeLauncherPopup(false);
  closeContextPopup();
  const hasMultiSpaces = !opts.machine && (spaces() || []).length > 1;
  return openOverlay({
    kind: "dialog",
    frame: "none",
    width: 456,
    height: hasMultiSpaces ? 364 : 316,
    mod: "orrery",
    props: {
      role: "launch-agent",
      spaceId: opts.spaceId || "",
      machine: opts.machine || "",
      preselectKey: opts.preselectKey || "",
      preselectName: opts.preselectName || "",
      preselectArgv: Array.isArray(opts.preselectArgv) ? opts.preselectArgv : null,
      initialName: opts.initialName || "",
    },
  });
}

export function openRenameAgentDialog(opts = {}) {
  closeLauncherPopup(false);
  closeContextPopup();
  const addr = opts.addr || "";
  const ag = addr ? (agents() || []).find((a) => a.address === addr) || null : null;
  const tm = addr ? (terminals() || []).find((x) => x.address === addr) || null : null;
  const pn = addr ? (panes() || []).find((x) => x.terminal === addr) || null : null;
  const programName =
    opts.programName ||
    (ag ? agentProgramName(ag) : cleanAgentName(tm?.program?.name || pn?.program?.name || "Terminal"));
  const resolvedCurrent =
    typeof opts.currentName === "string"
      ? opts.currentName
      : getCustomAgentName(addr) ||
        (ag && agentName(ag) !== programName ? agentName(ag) : "") ||
        (pn?.tab
          ? (() => {
              for (const sp of spaces() || []) {
                const tb = (sp?.tabs || []).find((x) => x?.id === pn.tab);
                if (tb?.named && tb.name && tb.name !== programName) return tb.name;
              }
              return "";
            })()
          : "");

  return openOverlay({
    kind: "dialog",
    frame: "none",
    width: 404,
    height: 194,
    mod: "orrery",
    props: {
      role: "rename-agent",
      addr,
      tabId: opts.tabId || ag?.tab || pn?.tab || "",
      currentName: resolvedCurrent,
      programName,
    },
  });
}

const STATUS_RANK = {
  blocked: 0,
  done: 1,
  working: 2,
  idle: 3,
};

export function sortAgentsByUrgency(list) {
  return [...(list || [])].sort((a, b) => {
    const aBlocked = a.status === "blocked" ? 0 : 1;
    const bBlocked = b.status === "blocked" ? 0 : 1;
    if (aBlocked !== bBlocked) return aBlocked - bBlocked;
    if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
    const ra = STATUS_RANK[a.status] ?? 4;
    const rb = STATUS_RANK[b.status] ?? 4;
    if (ra !== rb) return ra - rb;
    if ((b.seq ?? 0) !== (a.seq ?? 0)) return (b.seq ?? 0) - (a.seq ?? 0);
    return String(a.address || "").localeCompare(String(b.address || ""));
  });
}

export function syncAgentOrder() {
  const sorted = sortAgentsByUrgency(agents());
  setAgentOrder(sorted.map((a) => a.address));
  return sorted;
}

export function focusNextBlocked(view) {
  const blocked = sortAgentsByUrgency(agents()).filter((a) => a.status === "blocked");
  if (blocked.length === 0) return false;
  const idx = (view.blockedCursor || 0) % blocked.length;
  view.blockedCursor = idx + 1;
  const target = blocked[idx];
  if (isFocusMode()) {
    run("agent.focus", { terminal: target.address });
  } else {
    const openWins = readOpenWins();
    const rec = openWins[target.address];
    const cam = readCamera();
    if (rec && ((cam.zoom || 1.0) < LIVE_ZOOM_MIN || rec.suspended || !rec.overlayId)) {
      dispatchCosmosAction({ type: "focus-world-window", kind: "terminal", id: target.address });
    } else {
      openTerminalWindow(target.address);
    }
  }
  return true;
}

export function groupSubAgents(agentList, termList) {
  const byParent = new Map();
  const allSubAgents = [];
  const agentAddrs = new Set((agentList || []).map((a) => a.address).filter(Boolean));
  const terms = Array.isArray(termList) ? termList : terminals();

  for (const term of terms || []) {
    if (!term || !term.parent || !term.address) continue;
    if (term.parent === term.address) continue;
    const parentAddr = agentAddrs.has(term.parent) ? term.parent : null;
    allSubAgents.push(term);
    if (parentAddr) {
      if (!byParent.has(parentAddr)) byParent.set(parentAddr, []);
      byParent.get(parentAddr).push(term);
    }
  }

  return { byParent, allSubAgents };
}

export function findTabForAgent(ag, allSpaces) {
  if (!ag) return null;
  for (const sp of allSpaces || []) {
    if (sp.id !== ag.space) continue;
    for (const tb of sp.tabs || []) {
      if (tb.id === ag.tab) return tb;
    }
  }
  return null;
}

export function formatElapsed(sinceMs, nowMs = Date.now()) {
  if (typeof sinceMs !== "number" || !Number.isFinite(sinceMs) || sinceMs <= 0) {
    return "";
  }
  const diffSec = Math.max(0, Math.floor((nowMs - sinceMs) / 1000));
  if (diffSec < 60) return `${diffSec}s`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay}d`;
}

export function agentElapsed(ag, allSpaces, termMap) {
  if (!ag || !ag.address) return "";
  const now = Date.now();
  const sig = `${ag.status}:${ag.seq ?? 0}`;
  if (agentStatusSig.get(ag.address) !== sig) {
    agentStatusSig.set(ag.address, sig);
    const tab = findTabForAgent(ag, allSpaces);
    const term = termMap?.get(ag.address);
    const knownTs =
      (ag.status === "working" && tab?.working_since) ||
      tab?.changed_at ||
      term?.changed_at ||
      term?.started_at ||
      now;
    agentSeenAt.set(ag.address, knownTs);
  }
  const tab = findTabForAgent(ag, allSpaces);
  const since =
    (ag.status === "working" && tab?.working_since) ||
    agentSeenAt.get(ag.address) ||
    tab?.changed_at ||
    now;
  return formatElapsed(since, now);
}

export function agentLocation(ag, allSpaces) {
  if (!ag) return "";
  const sp = (allSpaces || []).find((s) => s.id === ag.space);
  const spName = sp
    ? sp.machine
      ? `${sp.machine}:${sp.name || "space"}`
      : sp.name || "space"
    : ag.space_name || "";
  const tabLabel = ag.tab_name || (ag.tab_index ? String(ag.tab_index) : "");
  return [spName, tabLabel].filter(Boolean).join(" · ");
}

export function agentActivity(ag, termMap) {
  if (!ag) return "";
  const term = termMap?.get(ag.address);
  const report = typeof term?.report === "string" ? term.report.trim() : "";
  if (report) return report;
  const title = typeof ag.title === "string" ? ag.title.trim() : "";
  const name = agentName(ag);
  if (title && title.toLowerCase() !== name.toLowerCase()) return title;
  return "";
}

export function agentTooltip(ag, allSpaces, termMap) {
  const loc = agentLocation(ag, allSpaces);
  const name = agentName(ag, { allSpaces });
  const prog = agentProgramName(ag);
  const titleHead = name.toLowerCase() !== prog.toLowerCase() ? `${name} (${prog})` : name;
  const st = ag?.status || "idle";
  const act = agentActivity(ag, termMap);
  const elapsed = agentElapsed(ag, allSpaces, termMap);
  const head = [titleHead, elapsed ? `${st} (${elapsed})` : st, loc].filter(Boolean).join(" · ");
  const body = act ? `\n${act}` : "";
  return `${head}${body}\nclick: open window · right-click: agent menu`;
}

export function spaceTooltip(sp, gitBySpace) {
  if (!sp) return "";
  const gi = gitBySpace?.[sp.id];
  const branch = gi?.branch || sp.branch || "";
  const dirty = gi?.dirtyCount ? ` · ${gi.dirtyCount} modified` : "";
  const tabCount = (sp.tabs || []).length;
  const tabText = `${tabCount} terminal${tabCount === 1 ? "" : "s"}`;
  const title = spaceDisplayName(sp);
  const lines = [
    `${title}${branch ? ` (${branch}${dirty})` : ""} · ${tabText}`,
    shortFolder(sp.folder || ""),
    "click: open · right-click: space menu · double-click: rename",
  ].filter(Boolean);
  return lines.join("\n");
}

// --- Throttled Git Polling (15s on active space) ---

export function resolveActiveGitTarget() {
  const allSpaces = spaces() || [];
  const foc = focused();
  const activeSpace =
    (foc?.space && allSpaces.find((sp) => sp.id === foc.space)) ||
    allSpaces.find((sp) => sp.active) ||
    allSpaces[0];
  if (!activeSpace) {
    return { spaceId: "", cwd: "", machine: null, fallbackBranch: "" };
  }
  const spaceTabIds = new Set((activeSpace.tabs || []).map((tb) => tb?.id).filter(Boolean));
  const allPanes = panes() || [];
  const focPane =
    allPanes.find((p) => p.focused && spaceTabIds.has(p.tab)) ??
    allPanes.find((p) => spaceTabIds.has(p.tab) && p.cwd) ??
    null;
  const focCwdMatches = Boolean(foc?.cwd) && foc.space === activeSpace.id;
  const cwd = (focCwdMatches ? foc.cwd : "") || focPane?.cwd || activeSpace.folder || "";
  const machine = activeSpace.machine ?? null;
  const fallbackBranch = focPane?.branch || activeSpace.branch || "";
  const spaceId = activeSpace.id || "";
  return { spaceId, cwd, machine, fallbackBranch };
}

export async function pollGitStatus() {
  const { spaceId, cwd, machine, fallbackBranch } = resolveActiveGitTarget();
  if (!cwd) return null;
  if (machine) {
    const machRec = (machines() || []).find((m) => m && m.name === machine);
    if (machRec && machRec.layout !== "ready") return null;
  }
  const seq = ++gitPollSeq;

  try {
    const [statusRes, logRes] = await Promise.all([
      exec("git", ["status", "--porcelain=v1", "-b"], { cwd, on: machine, timeout: 4000 }),
      exec("git", ["log", "-1", "--format=%h\x1f%s"], { cwd, on: machine, timeout: 4000 }).catch(
        () => ({ code: 1, stdout: "", stderr: "" })
      ),
    ]);
    // Drop stale response if another poll started or user switched space/cwd mid-flight
    if (seq !== gitPollSeq) return null;
    const latestTarget = resolveActiveGitTarget();
    if (latestTarget.spaceId !== spaceId || latestTarget.cwd !== cwd) return null;

    if (statusRes.code !== 0) {
      const prev = readGitInfo();
      if (
        prev.spaceId === spaceId &&
        prev.cwd === cwd &&
        !prev.branch &&
        prev.dirtyCount === 0 &&
        !prev.commitSha
      ) {
        return prev;
      }
      const empty = { ...DEFAULT_GIT, spaceId, cwd, updatedAt: Date.now() };
      setShared(GIT_KEY, empty);
      return empty;
    }

    const lines = String(statusRes.stdout || "")
      .split(/\r?\n/)
      .filter((l) => l.length > 0);

    let branch = fallbackBranch;
    let dirtyCount = 0;
    for (const line of lines) {
      if (line.startsWith("## ")) {
        const raw = line.slice(3).trim();
        const cleaned = raw
          .replace(/^No commits yet on /, "")
          .replace(/^Initial commit on /, "")
          .split("...")[0]
          .split(" ")[0]
          .trim();
        if (cleaned && cleaned !== "HEAD") branch = cleaned;
      } else {
        dirtyCount++;
      }
    }

    let commitSha = "";
    let commitSubject = "";
    if (logRes && logRes.code === 0 && logRes.stdout) {
      const [sha, subj] = String(logRes.stdout).trim().split("\x1f");
      commitSha = (sha || "").trim();
      commitSubject = (subj || "").trim();
    }

    const prev = readGitInfo();
    const changed =
      prev.spaceId !== spaceId ||
      prev.cwd !== cwd ||
      prev.branch !== branch ||
      prev.dirtyCount !== dirtyCount ||
      prev.commitSha !== commitSha ||
      prev.commitSubject !== commitSubject;

    if (!changed) return prev;

    const next = {
      spaceId,
      branch,
      dirtyCount,
      commitSha,
      commitSubject,
      cwd,
      updatedAt: Date.now(),
    };
    setShared(GIT_KEY, next);
    return next;
  } catch (_err) {
    return null;
  }
}

// --- Async Installed Agents Loader ---

export function loadKnownAgents(view, cx, machine) {
  const seq = (view.agentSeq = (view.agentSeq || 0) + 1);
  view.agentLoading = true;
  view.agentError = "";
  view.agentMachine = machine ?? null;
  view.agentLoaded = true;

  cx.spawn(async (asyncCx) => {
    try {
      const list = await knownAgents({ on: machine ?? null });
      if (view.agentSeq !== seq) return;
      view.agentLoading = false;
      view.agentList = Array.isArray(list) ? list : [];
      view.agentError = "";
      asyncCx.notify();
    } catch (err) {
      if (view.agentSeq !== seq) return;
      view.agentLoading = false;
      view.agentList = [];
      view.agentError = String(err?.message || err || "could not list agents");
      asyncCx.notify();
    }
  });
}

// --- Multi-Machine SSH Discovery & Management ---

export async function pollMachinesList() {
  const seq = ++machinesPollSeq;
  try {
    const res = await hc(["machine", "ls", "--json"]);
    if (seq !== machinesPollSeq || !res || res.code !== 0) return null;
    const parsed = JSON.parse(res.stdout || "{}");
    const rawList = Array.isArray(parsed?.machines) ? parsed.machines : [];
    const normalized = rawList
      .filter((m) => m && typeof m.name === "string" && m.name.trim() && !m.temporary)
      .map((m) => ({
        name: String(m.name).trim(),
        state: typeof m.state === "string" ? m.state : "unknown",
        host:
          typeof m.target === "string"
            ? m.target
            : typeof m.host === "string"
              ? m.host
              : "",
        via: Boolean(m.via),
        session: typeof m.session === "string" ? m.session : "",
        why: typeof m.why === "string" ? m.why : "",
      }));
    const prev = shared(MACHINES_KEY);
    const prevJson = JSON.stringify(Array.isArray(prev) ? prev : []);
    const nextJson = JSON.stringify(normalized);
    if (prevJson !== nextJson) {
      setShared(MACHINES_KEY, normalized);
    }
    return normalized;
  } catch (_err) {
    return null;
  }
}

export function readMachinesList() {
  const rawHc = shared(MACHINES_KEY);
  const hcList = Array.isArray(rawHc) ? rawHc : [];
  const layoutList = machines() || [];
  const allSpaces = spaces() || [];

  const hcByName = new Map();
  for (const m of hcList) {
    if (m && typeof m.name === "string" && m.name) {
      hcByName.set(m.name, m);
    }
  }

  const layoutByName = new Map();
  let localLayout = "ready";
  for (const m of layoutList) {
    if (!m) continue;
    if (m.name === null || m.name === "") {
      localLayout = m.layout || "ready";
    } else {
      layoutByName.set(m.name, m.layout || "unavailable");
    }
  }

  const spaceCountByName = new Map();
  let localSpaceCount = 0;
  for (const sp of allSpaces) {
    if (!sp) continue;
    if (sp.machine) {
      spaceCountByName.set(sp.machine, (spaceCountByName.get(sp.machine) || 0) + 1);
    } else {
      localSpaceCount++;
    }
  }

  const remoteNames = new Set([
    ...hcByName.keys(),
    ...layoutByName.keys(),
    ...spaceCountByName.keys(),
  ]);

  const result = [
    {
      name: null,
      label: "This computer",
      isLocal: true,
      state: "connected",
      layout: localLayout,
      host: "",
      via: false,
      session: "",
      why: "",
      spaceCount: localSpaceCount,
    },
  ];

  for (const name of [...remoteNames].sort()) {
    const hcRec = hcByName.get(name) || null;
    const hasLiveLayout = layoutByName.has(name);
    const layoutState = hasLiveLayout
      ? layoutByName.get(name)
      : hcRec?.state === "connected"
        ? "ready"
        : "unavailable";
    const inferredState =
      hcRec?.state ||
      (layoutState === "ready" ? "connected" : layoutState === "loading" ? "connecting" : "asleep");
    result.push({
      name,
      label: name,
      isLocal: false,
      state: inferredState,
      layout: layoutState,
      hasLiveLayout,
      host: hcRec?.host || "",
      via: Boolean(hcRec?.via),
      session: hcRec?.session || "",
      why: hcRec?.why || "",
      spaceCount: spaceCountByName.get(name) || 0,
    });
  }

  return result;
}

export function machineStatusInfo(m, t = {}) {
  if (!m || m.isLocal) {
    return {
      dotColor: t.done || "#5fd4b8",
      label: "connected",
      connected: true,
      needsLogin: false,
      loading: false,
      rebuilt: false,
    };
  }
  const st = m.state || "asleep";
  const layoutState = m.layout || "unavailable";
  const rebuilt =
    st === "unreachable" && /^a different core answers there \("[^"]+"\)$/.test(m.why || "");

  if (st === "needs_login") {
    return {
      dotColor: t.blocked || "#f06449",
      label: "needs login",
      connected: false,
      needsLogin: true,
      loading: false,
      rebuilt: false,
    };
  }
  if (rebuilt) {
    return {
      dotColor: t.blocked || "#f06449",
      label: "rebuilt",
      connected: false,
      needsLogin: false,
      loading: false,
      rebuilt: true,
    };
  }
  if (layoutState === "loading" || st === "connecting") {
    return {
      dotColor: t.working || "#e8a849",
      label: "loading",
      connected: false,
      needsLogin: false,
      loading: true,
      rebuilt: false,
    };
  }
  if (layoutState === "ready" || (st === "connected" && !m.hasLiveLayout)) {
    return {
      dotColor: t.done || "#5fd4b8",
      label: "connected",
      connected: true,
      needsLogin: false,
      loading: false,
      rebuilt: false,
    };
  }
  return {
    dotColor: t.dim || "#4d5870",
    label: layoutState === "unavailable" && st === "connected" ? "offline" : st.replace(/_/g, " "),
    connected: false,
    needsLogin: false,
    loading: false,
    rebuilt: false,
  };
}

export function openAddMachineDialog() {
  run("mod.open", { name: "machine-add" });
}

export function openMachinesSettings() {
  run("app.settings", { section: "machines" });
}

export function removeMachine(cx, name) {
  if (!name) return;
  const runRm = async (asyncCx) => {
    let ok = false;
    try {
      const res = await hc(["machine", "rm", name, "--json"]);
      ok = Boolean(res && res.code === 0);
    } catch (_err) {
      // Ignore transient CLI error
    }
    if (ok) {
      const prefix = `${name}/`;
      const spPos = readSpacePositions();
      let spChanged = false;
      for (const id of Object.keys(spPos)) {
        if (id.startsWith(prefix)) {
          delete spPos[id];
          spChanged = true;
        }
      }
      if (spChanged) setShared(SPACE_POS_KEY, spPos);

      const wins = readOpenWins();
      let winChanged = false;
      for (const [addr, rec] of Object.entries(wins)) {
        if (addr.startsWith(prefix)) {
          if (rec?.overlayId) {
            try {
              closeOverlay(rec.overlayId);
            } catch (_e) {
              // ignore
            }
          }
          delete wins[addr];
          winChanged = true;
        }
      }
      if (winChanged) setShared(OPEN_WINS_KEY, wins);
    }
    await pollMachinesList();
    asyncCx?.notify?.();
  };
  if (cx?.spawn) {
    cx.spawn(runRm);
  } else {
    runRm(null);
  }
}

export function reconnectMachine(cx, name) {
  if (!name) return;
  const rec = readMachinesList().find((m) => !m.isLocal && m.name === name) || null;
  const info = machineStatusInfo(rec);

  if (info.needsLogin) {
    const localSpace = (spaces() || []).find((sp) => !sp.machine) || null;
    if (localSpace && cx?.spawn) {
      const vp = getViewportDims();
      spawnTerminalInSpace(cx, localSpace.id, {
        argv: ["hc", "machine", "login", name],
        name: `login:${name}`,
        vpW: vp.w,
        vpH: vp.h,
      });
    } else {
      openMachinesSettings();
    }
    return;
  }

  if (info.rebuilt && rec?.host && cx?.spawn) {
    cx.spawn(async (asyncCx) => {
      try {
        const rmRes = await hc(["machine", "rm", name, "--json"]);
        if (!rmRes || rmRes.code !== 0) {
          openMachinesSettings();
          return;
        }
        const addArgs = ["machine", "add"];
        if (rec.via) addArgs.push("--via", rec.host);
        else addArgs.push(rec.host);
        addArgs.push("--name", name);
        if (rec.session) addArgs.push("--session", rec.session);
        addArgs.push("--json");
        const addRes = await hc(addArgs);
        if (!addRes || addRes.code !== 0) {
          openMachinesSettings();
        }
      } catch (_err) {
        openMachinesSettings();
      }
      await pollMachinesList();
      asyncCx.notify();
    });
    return;
  }

  // Try refreshing first; open Machines settings so user can inspect / reconnect / login.
  openMachinesSettings();
  if (cx?.spawn) {
    cx.spawn(async (asyncCx) => {
      await pollMachinesList();
      asyncCx.notify();
    });
  }
}

export function spawnAgentOnMachine(cx, machineName, opts = {}) {
  const allSpaces = spaces() || [];
  const existing = allSpaces.find((sp) => (sp.machine || null) === (machineName || null)) || null;
  if (existing) {
    spawnTerminalInSpace(cx, existing.id, opts);
    return;
  }
  spawnNewSpace(cx, {
    machine: machineName || "",
    argv: opts.argv,
    tab: opts.name,
    customName: opts.customName,
    task: opts.task,
    vpW: opts.vpW,
    vpH: opts.vpH,
  });
}

// --- Local Clock Helper (HH:MM) ---

export function formatClockHHMM(now = new Date()) {
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}
