// Orrery — Full-Screen Living Deep-Space ASCII Cosmos Engine (Layer Composer).
// Composes all unified world-space layers (`(wx * z + fgX, wy * z + fgY)`):
//   - Layer 0 / 0.5 : Starfield, Tidal Lensing, Silence Pockets & 12 Zoom Constellations (`cosmos/backdrop.js`)
//   - Layer 1A      : Ancient Outer-Dark Landmarks, Binary Star Pair, Pulsar, Obelisk (`cosmos/landmarks.js`)
//   - Layer 1B–1F   : Singularity, Drifters, Leviathans, Anomalies, Scars & Micro-Encounters (`cosmos/entities.js`)
//   - Layer 2–5     : SSH Star-Systems, Planetoids, Agents, Sub-Agents, Notes & World Windows (`cosmos/workspace.js`)
//
// Strict GPUI invariants:
// - Never pass `"transparent"` to `.bg()` (always `CLEAR = "#00000000"`).
// - Always pass pixel strings (e.g. `"16px"`) to `.line_height(...)`.
// - Square corners everywhere; unique `.id(...)` on every animated element.

import { div } from "gpui-kit";
import { v_flex } from "gpui-base";
import { CLEAR, MONO } from "./ascii.js";
import {
  COSMIC_LANDMARKS,
  FONT_SIZE,
  isAddressOpen,
  lookupGitForSpace,
  resolvePalette,
  SMALL_FONT,
} from "./cosmos/palette.js";
import { renderDeepSpaceBackdrop, renderZoomStarChart } from "./cosmos/backdrop.js";
import {
  renderBinaryStarPair,
  renderObeliskHalo,
  renderOuterDarkLandmarks,
  renderPulsarBeacon,
} from "./cosmos/landmarks.js";
import {
  renderAbyssalLeviathan,
  renderBlackHole,
  renderCosmicScars,
  renderDynamicAnomalies,
  renderPhysicalBodies,
  renderSpaceEncounters,
} from "./cosmos/entities.js";
import {
  computePlanetPositions,
  renderAgentCraft,
  renderMachineStarSystems,
  renderNoteObject,
  renderPlanetoid,
  renderSubAgentProbe,
  renderWorldWindowCard,
} from "./cosmos/workspace.js";

export { computePlanetPositions, COSMIC_LANDMARKS };

export function renderCosmos({
  vpW = 1440,
  vpH = 900,
  camX = 0,
  camY = 0,
  zoom = 1.0,
  isPanning = false,
  draggingNoteId = null,
  draggingSpaceId = null,
  draggingWinKey = null,
  worldWindows = [],
  spaces = [],
  spacePositions = null,
  machinesList = [],
  agents = [],
  subAgents = [],
  notes = [],
  activeSpaceId = null,
  focusedTerminal = null,
  openWindowAddrs = null,
  gitBySpace = null,
  anomalies = null,
  theme = null,
  platform = "linux",
  handlers = {},
} = {}) {
  const width = Math.max(360, Math.round(Number(vpW) || 1440));
  const height = Math.max(260, Math.round(Number(vpH) || 900));
  const pal = resolvePalette(theme);
  const z = typeof zoom === "number" && Number.isFinite(zoom) ? Math.max(0.3, Math.min(1.0, zoom)) : 1.0;

  // ONE Unified World-Space Projection `(wx * z + fgX, wy * z + fgY)` across ALL layers
  const fgX = Number.isFinite(Number(camX)) ? Number(camX) : 0;
  const fgY = Number.isFinite(Number(camY)) ? Number(camY) : 0;
  const simNow = typeof anomalies?.simNow === "number" && anomalies.simNow > 0 ? anomalies.simNow : Date.now();

  const spaceList = Array.isArray(spaces) ? spaces.filter(Boolean) : [];
  const machineRecords = Array.isArray(machinesList) ? machinesList.filter(Boolean) : [];
  const agentList = Array.isArray(agents) ? agents.filter(Boolean) : [];
  const subList = Array.isArray(subAgents) ? subAgents.filter(Boolean) : [];
  const noteList = Array.isArray(notes) ? notes.filter(Boolean) : [];
  const worldWinList = Array.isArray(worldWindows) ? worldWindows.filter(Boolean) : [];

  // Reactive Cosmos Entropy: subtle ambient agitation when agents are blocked or working
  const blockedCount = agentList.filter((a) => a.status === "blocked").length;
  const workingCount = agentList.filter((a) => a.status === "working").length;
  const entropy = {
    hasBlocked: blockedCount > 0,
    isWorking: workingCount > 0,
    blockedCount,
    workingCount,
  };

  const resolvedActiveId = activeSpaceId || spaceList.find((s) => s.active)?.id || spaceList[0]?.id || null;
  const focusedAddr =
    typeof focusedTerminal === "string"
      ? focusedTerminal
      : focusedTerminal && typeof focusedTerminal === "object"
        ? focusedTerminal.address || null
        : null;

  // Compute foreground planetoid positions projected through exact float world-space camera
  const basePositions = computePlanetPositions(spaceList, width, height, spacePositions);
  const positions = basePositions.map((pos) => ({
    ...pos,
    x: pos.x * z + fgX,
    y: pos.y * z + fgY,
  }));
  const posBySpaceId = new Map();
  let activePos = null;

  for (let i = 0; i < spaceList.length; i++) {
    const sp = spaceList[i];
    const pos = positions[i];
    posBySpaceId.set(sp.id, pos);
    if (sp.id === resolvedActiveId) activePos = pos;
  }

  const focalCenter = activePos || positions[0] || {
    x: Math.round((width >= 1120 ? width * 0.21 : width * 0.5) * z + fgX),
    y: Math.round(height * 0.45 * z + fgY),
    orbitRx: 150,
    orbitRy: 100,
  };

  // Group agents by space (fallback to active space or first space)
  const agentsBySpace = new Map();
  const blockedSpaceIds = new Set();
  const agentPosByAddr = new Map();

  for (const ag of agentList) {
    const targetSpaceId = posBySpaceId.has(ag.space) ? ag.space : resolvedActiveId || spaceList[0]?.id || "__orphan__";
    if (!agentsBySpace.has(targetSpaceId)) agentsBySpace.set(targetSpaceId, []);
    agentsBySpace.get(targetSpaceId).push(ag);
    if (ag.status === "blocked") blockedSpaceIds.add(targetSpaceId);
    agentPosByAddr.set(ag.address, posBySpaceId.get(targetSpaceId) || focalCenter);
  }

  const children = [];
  const singularityState = anomalies?.singularity || null;
  const landmarkReact = anomalies?.landmarkReact || null;

  // LAYER 0: Deep-Space Starfield, Tidal Lensing, Unstable Stars & Outer Dark Void Pockets
  for (const el of renderDeepSpaceBackdrop(width, height, pal, fgX, fgY, z, entropy, singularityState)) {
    children.push(el);
  }

  // LAYER 0.5: Zoom-Revealed Celestial Star Signs (12 wide-span ASCII constellations)
  for (const el of renderZoomStarChart(width, height, pal, fgX, fgY, z, singularityState)) {
    children.push(el);
  }

  // LAYER 1: Living Cosmic Entities — Landmarks, Leviathans, Physical Drifters, Singularity,
  // Obelisk, Encounters (Micro-Skirmishes), Anomalies & Scars ON TOP
  for (const el of renderOuterDarkLandmarks(width, height, pal, fgX, fgY, z, handlers, landmarkReact, simNow)) {
    children.push(el);
  }
  for (const el of renderBinaryStarPair(width, height, pal, fgX, fgY, z, simNow)) {
    children.push(el);
  }
  const pulsarEl = renderPulsarBeacon(width, height, pal, fgX, fgY, z);
  if (pulsarEl) children.push(pulsarEl);

  for (const el of renderAbyssalLeviathan(anomalies?.leviathan || null, pal, fgX, fgY, z, width, height, handlers, simNow)) {
    children.push(el);
  }
  for (const el of renderPhysicalBodies(anomalies?.bodies || [], pal, fgX, fgY, z, width, height, handlers, simNow)) {
    children.push(el);
  }
  for (const el of renderBlackHole(width, height, pal, fgX, fgY, z, entropy, singularityState, handlers, simNow)) {
    children.push(el);
  }
  for (const el of renderObeliskHalo(width, height, pal, fgX, fgY, z, handlers, landmarkReact, simNow)) {
    children.push(el);
  }
  for (const el of renderSpaceEncounters(anomalies?.encounters || [], pal, fgX, fgY, z, width, height, simNow)) {
    children.push(el);
  }
  for (const el of renderDynamicAnomalies(
    anomalies?.events || [],
    pal,
    fgX,
    fgY,
    z,
    entropy,
    width,
    height,
    handlers,
    simNow
  )) {
    children.push(el);
  }
  for (const el of renderCosmicScars(anomalies?.scars || [], pal, fgX, fgY, z, width, height, simNow)) {
    children.push(el);
  }

  // LAYER 2: Foreground Orbital Plane — Multi-Machine Star-System Relays & Space Planetoids
  for (const el of renderMachineStarSystems(spaceList, basePositions, machineRecords, fgX, fgY, z, width, height, pal, handlers)) {
    children.push(el);
  }

  const planetCullPad = 260 * z + 180;
  if (spaceList.length === 0) {
    const ucW = Math.max(130, Math.round(280 * z));
    const fEmpty = Math.max(4, FONT_SIZE * z);
    const lhEmpty = `${Math.max(5.5, 16 * z).toFixed(2)}px`;
    const compassRose = div()
      .id("orrery-uncharted-rose")
      .bg(CLEAR)
      .loop("opacity", { from: 0.45, to: 0.92, period: 4200, easing: "ease-in-out" })
      .child(
        v_flex()
          .items_center()
          .bg(CLEAR)
          .child(
            div()
              .font_family(MONO)
              .text_size(fEmpty)
              .line_height(lhEmpty)
              .text_color(pal.ringMid)
              .child("  .─+─.  ")
          )
          .child(
            div()
              .font_family(MONO)
              .text_size(fEmpty)
              .line_height(lhEmpty)
              .text_color(pal.accent)
              .font_bold()
              .child("· ( ✦ ) ·")
          )
          .child(
            div()
              .font_family(MONO)
              .text_size(fEmpty)
              .line_height(lhEmpty)
              .text_color(pal.ringMid)
              .child("  '─+─'  ")
          )
      );
    children.push(
      v_flex()
        .id("orrery-uncharted")
        .absolute()
        .left(Math.round(focalCenter.x - ucW / 2))
        .top(Math.round(focalCenter.y - 48 * z))
        .w(ucW)
        .items_center()
        .gap(Math.max(3, Math.round(6 * z)))
        .bg(CLEAR)
        .child(compassRose)
        .child(
          div()
            .font_family(MONO)
            .text_size(Math.max(4, SMALL_FONT * z))
            .line_height(`${Math.max(5.5, 14 * z).toFixed(2)}px`)
            .text_color(pal.muted)
            .bg(pal.canvas)
            .px(Math.max(3, Math.round(6 * z)))
            .child("no spaces yet · right-click to begin")
        )
    );
  } else {
    // Hoist actively dragged planetoid to the end of Layer 2 so it floats cleanly above sibling spaces!
    const draggedPlanetNodes = [];
    for (let i = 0; i < spaceList.length; i++) {
      const sp = spaceList[i];
      const pos = positions[i];
      const basePos = basePositions[i];
      const isDragging = Boolean(draggingSpaceId && sp.id && draggingSpaceId === sp.id);
      if (
        !isDragging &&
        (pos.x < -planetCullPad ||
          pos.x > width + planetCullPad ||
          pos.y < -planetCullPad ||
          pos.y > height + planetCullPad)
      ) {
        continue;
      }
      const gitInfo = lookupGitForSpace(gitBySpace, sp);
      const isActive = sp.id === resolvedActiveId;
      const hasBlocked = blockedSpaceIds.has(sp.id);

      const planetNodes = renderPlanetoid(sp, i, pos, {
        basePos,
        isActive,
        hasBlocked,
        isDragging,
        spAgents: agentsBySpace.get(sp.id) || [],
        gitInfo,
        pal,
        handlers,
        singleSpace: spaceList.length === 1,
        z,
        simNow,
      });
      if (isDragging) {
        for (const node of planetNodes) draggedPlanetNodes.push(node);
      } else {
        for (const node of planetNodes) children.push(node);
      }
    }
    for (const node of draggedPlanetNodes) children.push(node);
  }

  // LAYER 3: Continuously Orbiting Agent Spacecraft & Sub-Agent Probes
  const orbitCullPad = 320 * z + 180;
  for (const [spId, spAgents] of agentsBySpace.entries()) {
    const centerPos = posBySpaceId.get(spId) || focalCenter;
    if (
      centerPos.x < -orbitCullPad ||
      centerPos.x > width + orbitCullPad ||
      centerPos.y < -orbitCullPad ||
      centerPos.y > height + orbitCullPad
    ) {
      continue;
    }
    for (let k = 0; k < spAgents.length; k++) {
      const ag = spAgents[k];
      const isOpen = isAddressOpen(openWindowAddrs, ag.address) || (focusedAddr && focusedAddr === ag.address);
      children.push(renderAgentCraft(ag, k, centerPos, Boolean(isOpen), pal, handlers, z, simNow));
    }
  }

  for (let s = 0; s < subList.length; s++) {
    const sub = subList[s];
    const centerPos =
      (sub.parent && agentPosByAddr.get(sub.parent)) ||
      (sub.space && posBySpaceId.get(sub.space)) ||
      focalCenter;
    if (
      centerPos.x < -orbitCullPad ||
      centerPos.x > width + orbitCullPad ||
      centerPos.y < -orbitCullPad ||
      centerPos.y > height + orbitCullPad
    ) {
      continue;
    }
    children.push(renderSubAgentProbe(sub, s, centerPos, pal, handlers, z, simNow));
  }

  // LAYER 4: Physical Floating Scratchpad Note Slates in Space (dragged note hoisted on top!)
  const noteCullW = 220 * z + 60;
  const noteCullH = 140 * z + 60;
  let draggedNoteNode = null;
  for (let nIdx = 0; nIdx < noteList.length; nIdx++) {
    const note = noteList[nIdx];
    const isDragging = Boolean(draggingNoteId && note.id && draggingNoteId === note.id);
    const nx = (Number(note.x) || 0) * z + fgX;
    const ny = (Number(note.y) || 0) * z + fgY;
    if (!isDragging && (nx < -noteCullW || nx > width + 60 || ny < -noteCullH || ny > height + 60)) {
      continue;
    }
    const noteNode = renderNoteObject(note, nIdx, fgX, fgY, pal, handlers, draggingNoteId, z);
    if (isDragging) {
      draggedNoteNode = noteNode;
    } else {
      children.push(noteNode);
    }
  }
  if (draggedNoteNode) children.push(draggedNoteNode);

  // LAYER 5: Scaled World-Space Window Objects (ONLY when suspended/zoomed/dragging)
  for (const winObj of worldWinList) {
    const wKey = `${winObj.kind}:${winObj.id}`;
    const isDragging = draggingWinKey === wKey;
    if (winObj.isLiveMounted && !isDragging) {
      continue;
    }
    const sx = (winObj.wx || 0) * z + fgX;
    const sy = (winObj.wy || 0) * z + fgY;
    const sw = Math.max(84, (winObj.width || 600) * z);
    const sh = Math.max(54, (winObj.height || 400) * z);
    if (!isDragging && (sx + sw < -40 || sx > width + 40 || sy + sh < -40 || sy > height + 40)) {
      continue;
    }
    children.push(renderWorldWindowCard(winObj, pal, fgX, fgY, z, handlers, isDragging, platform));
  }

  const canvas = div()
    .id("orrery-cosmos-canvas")
    .relative()
    .size_full()
    .overflow_hidden()
    .bg(pal.canvas);

  let root = (isPanning ? canvas.cursor_grabbing() : canvas.cursor_grab())
    .on_mouse_down("left", (e, cx) => {
      if (handlers?.onPanStart) handlers.onPanStart(e, cx);
    })
    .on_mouse_move((e, cx) => {
      if (handlers?.onPanMove) handlers.onPanMove(e, cx);
    })
    .on_mouse_up("left", (e, cx) => {
      if (handlers?.onPanEnd) handlers.onPanEnd(e, cx);
    })
    .on_mouse_down("right", (e, cx) => {
      if (handlers?.onDesktopRightClick) handlers.onDesktopRightClick(e, cx);
    })
    .on_scroll_wheel((e, cx) => {
      if (handlers?.onWheel) handlers.onWheel(e, cx);
    })
    .on_click((e, cx) => {
      if (handlers?.onDesktopClick) handlers.onDesktopClick(e, cx);
    })
    .children(children);

  if (typeof root.on_pinch === "function") {
    root = root.on_pinch((e, cx) => {
      if (handlers?.onPinch) handlers.onPinch(e, cx);
    });
  }
  return root;
}
