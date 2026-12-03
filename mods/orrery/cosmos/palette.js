// Orrery Cosmos — Deep-Space Palette, World Constants, Landmark Coordinates & Formatting Helpers.
import { CLEAR, safeHex } from "../ascii.js";

export const CELL_W = 7.8;
export const CELL_H = 16;
export const FONT_SIZE = 13;
export const LINE_H = "16px";
export const SMALL_FONT = 11;
export const SMALL_LINE_H = "14px";
export const TINY_FONT = 10;
export const TINY_LINE_H = "13px";

export const SKY_REF_W = 1600;
export const SKY_REF_H = 1000;

// Canonical world-space coordinates for static celestial landmarks (shared with director.js for meteor impacts & encounters)
export const COSMIC_LANDMARKS = [
  { id: "leviathan-ruin", x: -1370, y: -590, radius: 74 },
  { id: "dyson", x: 2860, y: -435, radius: 68 },
  { id: "array", x: 2460, y: 1790, radius: 56 },
  { id: "astrolabe", x: -1290, y: 1592, radius: 72 },
  { id: "gate", x: 925, y: -1034, radius: 62 },
  { id: "ark", x: 3060, y: 958, radius: 78 },
  { id: "obelisk", x: -210, y: SKY_REF_H * 0.84, radius: 44 },
];

// --- Cohesive Deep-Space Palettes ---

export const DARK_PAL = {
  canvas: "#050810",
  orbitDot: "#334769",
  orbitActive: "#7d6338",
  orbitBlocked: "#8c3a2d",
  starDust: "#223047",
  starMid: "#4a6285",
  starWarm: "#a8936a",
  starCool: "#7fa4cf",
  wisp: "#263854",
  binaryGold: "#d9a85b",
  binaryBlue: "#7fa8d8",
  pulsar: "#8db9e6",
  moonNatural: "#8a9cb8",
  // Planetoid 0: The Ringed World
  ringHi: "#f2c36b",
  ringMid: "#c98c42",
  ringDim: "#7a552a",
  bodyHi: "#84a4cc",
  bodyMid: "#4d6a91",
  bodyShade: "#2a3e5c",
  // Planetoid 1: The Little-Prince World
  treeHi: "#6ec492",
  treeMid: "#3f8761",
  trunk: "#9e7a54",
  beacon: "#ffe28a",
  rockHi: "#cca982",
  rockMid: "#8f7154",
  rockShade: "#544130",
  // Planetoid 2: The Observatory Moon
  dish: "#5ad6ba",
  brassHi: "#f2c672",
  brassMid: "#b88a44",
  lunarHi: "#cfd8e6",
  lunarMid: "#8795ab",
  lunarShade: "#4b576e",
  // Planetoid 3: The Crystal Bastion
  spire: "#ffe28a",
  crystalHi: "#7cf2d6",
  crystalMid: "#3ca892",
  facetHi: "#7f92b3",
  facetMid: "#4a5975",
  facetShade: "#273347",
  // Collar & UI (aligned 1:1 with themes/orrery.json)
  background: "#080c16",
  chrome: "#0c1220",
  surface: "#0e1526",
  hover: "#1c2b47",
  foreground: "#ebe6dc",
  accent: "#e8aa4c",
  title: "#ebe6dc",
  titleActive: "#f4c574",
  branch: "#5ad6ba",
  dirty: "#e8aa4c",
  tabActive: "#f4c574",
  tabInactive: "#828fa8",
  tabAdd: "#566680",
  remote: "#82add4",
  collarBg: "#050810e6",
  collarBorder: "#21304a",
  collarHover: "#1c2b47",
  // Agent Spacecraft
  working: "#e8aa4c",
  workingHi: "#ffe296",
  workingBg: "#171209e6",
  blocked: "#f06850",
  blockedHi: "#ff9b87",
  blockedBg: "#26100ce8",
  done: "#5ad6ba",
  doneHi: "#94f2db",
  doneBg: "#0a1f1be6",
  idle: "#727f99",
  idleHi: "#c2cbdb",
  idleBg: "#0c1220e0",
  openTag: "#5ad6ba",
  subProbe: "#8fb7d9",
  muted: "#8f9bb3",
  dim: "#54627d",
  // Cosmic-Horror Anomalies (deep obsidian, muted violet-indigo, eerie crimson-ember, cold eldritch teal)
  voidShadow: "#1b162e",
  voidTendril: "#251e3b",
  voidTendrilHi: "#392e59",
  voidDeep: "#27213e",
  voidRim: "#493d70",
  voidBone: "#9e98ab",
  voidEmber: "#9c3540",
  voidEmberHi: "#c74a54",
  voidEmberGlow: "#e07b5c",
  voidDread: "#b83a44",
  voidDreadHi: "#e8545c",
  voidTeal: "#2d6e6c",
  voidTealHi: "#4ea39e",
  voidTealGlow: "#d6fff6",
  voidObeliskHi: "#6d6687",
  voidObeliskMid: "#3e3759",
  // Multi-Machine Star-System Relay Markers
  machineConnected: "#5ad6ba",
  machineLoading: "#e8aa4c",
  machineLogin: "#f06850",
  machineOffline: "#54627d",
  machineBg: "#080d18e6",
};

// --- Utilities ---

export function withAlpha(hex, aa) {
  const s = safeHex(hex, "");
  if (s.length < 7) return CLEAR;
  return `${s.slice(0, 7)}${aa}`;
}

export function resolvePalette(theme) {
  const base = DARK_PAL;
  if (!theme || typeof theme !== "object") return base;
  const canvas = safeHex(theme.canvas, base.canvas);
  const background = safeHex(theme.background, base.background);
  const chrome = safeHex(theme.chrome, base.chrome);
  const surface = safeHex(theme.surface, base.surface);
  const hover = safeHex(theme.hover, base.hover);
  const foreground = safeHex(theme.foreground, base.foreground);
  const muted = safeHex(theme.muted, base.muted);
  const dim = safeHex(theme.dim, base.dim);
  const idle = safeHex(theme.idle || theme.muted, base.idle);
  const accent = safeHex(theme.accent, base.accent);
  const working = safeHex(theme.working || theme.accent, base.working);
  const blocked = safeHex(theme.blocked, base.blocked);
  const done = safeHex(theme.done, base.done);
  const border = safeHex(theme.border, base.collarBorder);
  return {
    ...base,
    canvas,
    background,
    chrome,
    surface,
    hover,
    foreground,
    title: foreground,
    titleActive: accent,
    branch: done,
    dirty: accent,
    tabActive: accent,
    openTag: done,
    muted,
    dim,
    idle,
    accent,
    working,
    blocked,
    done,
    collarBg: withAlpha(canvas, "E4"),
    collarBorder: border,
    collarHover: hover,
    machineConnected: done,
    machineLoading: working,
    machineLogin: blocked,
    machineOffline: dim,
    machineBg: withAlpha(background, "E8"),
  };
}

export function hashString(str) {
  const s = String(str || "world");
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

export function sanitizeId(str) {
  const raw = String(str || "x");
  const clean = raw.replace(/[^a-zA-Z0-9_-]/g, "_");
  if (clean === raw && clean.length <= 32) return clean;
  return `${clean.slice(0, 24)}_${hashString(raw).toString(36)}`;
}

export function cleanCallsign(ag) {
  if (!ag) return "Agent";
  const custom = typeof ag._callsign === "string" ? ag._callsign.trim() : "";
  const tabName =
    !custom && typeof ag.tab_name === "string" && !/^\d+$/.test(ag.tab_name.trim())
      ? ag.tab_name.trim()
      : "";
  const raw = custom || tabName || ag.program?.name || ag.app || ag.title || "Agent";
  const text = String(raw).trim();
  if (!text) return "Agent";
  return text.length > 20 ? `${text.slice(0, 19)}~` : text;
}

export function cleanSpaceName(sp) {
  if (!sp) return "space";
  const raw = sp.name || (sp.folder ? String(sp.folder).split("/").filter(Boolean).pop() : "") || "space";
  const text = String(raw).trim() || "space";
  return text.length > 22 ? `${text.slice(0, 21)}~` : text;
}

export function cleanTabChipLabel(tb, tIdx) {
  if (tb && tb.named && typeof tb.name === "string") {
    const trimmed = tb.name.trim();
    if (trimmed) {
      return trimmed.length > 10 ? `${trimmed.slice(0, 9)}~` : trimmed;
    }
  }
  return String(tb?.index ?? tIdx + 1);
}

export const TAB_STATUS_RANK = { blocked: 0, working: 1, done: 2 };

export function resolveTabAgentStatus(tb, spAgents) {
  let best = "";
  let bestRank = 99;
  const consider = (st) => {
    if (st && Object.prototype.hasOwnProperty.call(TAB_STATUS_RANK, st)) {
      const r = TAB_STATUS_RANK[st];
      if (r < bestRank) {
        bestRank = r;
        best = st;
      }
    }
  };
  if (tb && tb.status) consider(tb.status);
  if (tb && tb.id && Array.isArray(spAgents)) {
    for (const ag of spAgents) {
      if (ag && ag.tab === tb.id) {
        consider(ag.status);
      }
    }
  }
  return best;
}

export function tabStatusDotColor(status, pal) {
  if (status === "blocked") return pal.blocked;
  if (status === "working") return pal.working;
  if (status === "done") return pal.done;
  return "";
}

export function lookupGitForSpace(gitBySpace, sp) {
  if (!sp || !sp.id) return { branch: sp?.branch || "", dirtyCount: 0, commitSha: "", commitSubject: "" };
  let raw = null;
  if (gitBySpace instanceof Map) {
    raw = gitBySpace.has(sp.id) ? gitBySpace.get(sp.id) : null;
  } else if (gitBySpace && typeof gitBySpace === "object" && Object.prototype.hasOwnProperty.call(gitBySpace, sp.id)) {
    raw = gitBySpace[sp.id];
  }
  return {
    branch: (raw && typeof raw.branch === "string" && raw.branch) || sp.branch || "",
    dirtyCount: raw && typeof raw.dirtyCount === "number" && Number.isFinite(raw.dirtyCount) ? raw.dirtyCount : 0,
    commitSha: (raw && typeof raw.commitSha === "string" && raw.commitSha) || "",
    commitSubject: (raw && typeof raw.commitSubject === "string" && raw.commitSubject) || "",
  };
}

export function isAddressOpen(openWindowAddrs, addr) {
  if (!addr || !openWindowAddrs) return false;
  if (typeof openWindowAddrs.has === "function") return openWindowAddrs.has(addr);
  if (Array.isArray(openWindowAddrs)) return openWindowAddrs.includes(addr);
  return false;
}

export function formatElapsedCompact(ag) {
  if (!ag) return "";
  if (typeof ag.elapsed === "string" && ag.elapsed.trim()) return ag.elapsed.trim();
  const since =
    (ag.status === "working" && ag.working_since) ||
    ag.changed_at ||
    ag.started_at ||
    0;
  if (typeof since !== "number" || !Number.isFinite(since) || since <= 0) return "";
  const sec = Math.max(0, Math.floor((Date.now() - since) / 1000));
  if (sec < 60) return `${sec}s`;
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h`;
  return `${Math.floor(hr / 24)}d`;
}
