// Orrery Full-Screen 60fps Live Wireframe Move, Edge-Snap & 8-Way Resize Overlay (`role: "resizer"`).
// Supports two seamless modes:
//   - `mode: "move"`   : Titlebar drag — tracks exact screen `(x, y)` with optional Left/Right/Full
//                        edge-snap zones (hold Shift to bypass snap) and syncs true world `(wx, wy)`
//   - `mode: "resize"` : 8-way border/corner resize (`n|s|e|w|ne|nw|se|sw`) anchoring opposite edge
// Commits on left mouse-up (only if dragged >= 4px); right-click or Escape cancels.

import { div } from "gpui-kit";
import { closeOverlay, props, theme } from "herdr";
import {
  applyWindowMove,
  applyWindowResize,
  CLEAR,
  computeSnapRect,
  getTopSafeMargin,
  getUiZoom,
  getViewportDims,
  MONO,
  windowToLayout,
  withAlpha,
} from "../state.js";

const EDGE_MARGIN = 6;
const MOVE_THRESHOLD = 4;
const SNAP_EDGE_PX = 14;

function minDimsForKind(winKind) {
  if (winKind === "note") return { minW: 240, minH: 160 };
  if (winKind === "tool") return { minW: 260, minH: 180 };
  return { minW: 260, minH: 180 };
}

function applyCursor(el, mode, dir) {
  if (mode === "move") return el.cursor_grabbing();
  if (dir === "nw" || dir === "se") return el.cursor_nwse_resize();
  if (dir === "ne" || dir === "sw") return el.cursor_nesw_resize();
  if (dir === "n" || dir === "s") return el.cursor_ns_resize();
  return el.cursor_ew_resize();
}

function computePreviewRect(view, p, overridePos = null, shiftHeld = false) {
  const vp = getViewportDims();
  // ONLY trust `view.vpW` after `on_size_change` has actually measured this resizer overlay!
  const vpW = Math.max(480, view._measured && view.vpW > 120 ? view.vpW : vp.w || 1600);
  const vpH = Math.max(320, view._measured && view.vpH > 120 ? view.vpH : vp.h || 1000);
  const { minW, minH } = minDimsForKind(p.winKind);
  const mode = p.mode === "move" ? "move" : "resize";
  const dir = typeof p.dir === "string" && p.dir ? p.dir : "se";

  const topM = getTopSafeMargin();
  const maxAllowedW = Math.max(minW, vpW - EDGE_MARGIN * 2);
  const maxAllowedH = Math.max(minH, vpH - topM - EDGE_MARGIN);
  const startW = Math.max(minW, Math.min(maxAllowedW, Math.round(p.startW || 600)));
  const startH = Math.max(minH, Math.min(maxAllowedH, Math.round(p.startH || 400)));
  const startX =
    typeof p.winX === "number" && Number.isFinite(p.winX)
      ? Math.max(EDGE_MARGIN, Math.min(Math.max(EDGE_MARGIN, vpW - startW - EDGE_MARGIN), Math.round(p.winX)))
      : EDGE_MARGIN;
  const startY =
    typeof p.winY === "number" && Number.isFinite(p.winY)
      ? Math.max(topM, Math.min(Math.max(topM, vpH - startH - EDGE_MARGIN), Math.round(p.winY)))
      : topM;
  const startMX = typeof p.startMouseX === "number" ? p.startMouseX : 0;
  const startMY = typeof p.startMouseY === "number" ? p.startMouseY : 0;

  const curMX =
    typeof overridePos?.x === "number"
      ? overridePos.x
      : typeof view.curMouseX === "number"
        ? view.curMouseX
        : startMX;
  const curMY =
    typeof overridePos?.y === "number"
      ? overridePos.y
      : typeof view.curMouseY === "number"
        ? view.curMouseY
        : startMY;

  const dx = curMX - startMX;
  const dy = curMY - startMY;
  const movedDist = Math.hypot(dx, dy);
  const maxRight = Math.max(EDGE_MARGIN + minW, vpW - EDGE_MARGIN);
  const maxBottom = Math.max(topM + minH, vpH - EDGE_MARGIN);

  if (mode === "move") {
    // Subtle magnetic edge-snap zones when dragging close to screen perimeter (hold Shift to bypass)
    if (!shiftHeld && movedDist >= 24 && vpW >= 720) {
      if (curMX <= SNAP_EDGE_PX) {
        const snap = computeSnapRect("left", vpW, vpH);
        return {
          newX: snap.x,
          newY: snap.y,
          newW: snap.width,
          newH: snap.height,
          mode,
          dir,
          movedDist,
          snapZone: "left",
          tileMode: snap.tileMode,
        };
      }
      if (curMX >= vpW - SNAP_EDGE_PX) {
        const snap = computeSnapRect("right", vpW, vpH);
        return {
          newX: snap.x,
          newY: snap.y,
          newW: snap.width,
          newH: snap.height,
          mode,
          dir,
          movedDist,
          snapZone: "right",
          tileMode: snap.tileMode,
        };
      }
      if (curMY <= Math.max(10, Math.min(topM, 18)) && (dy < -18 || (startY <= topM + 22 && dy < -4))) {
        const snap = computeSnapRect("full", vpW, vpH);
        return {
          newX: snap.x,
          newY: snap.y,
          newW: snap.width,
          newH: snap.height,
          mode,
          dir,
          movedDist,
          snapZone: "full",
          tileMode: snap.tileMode,
        };
      }
    }

    const newX = Math.max(
      EDGE_MARGIN,
      Math.min(Math.max(EDGE_MARGIN, vpW - startW - EDGE_MARGIN), Math.round(startX + dx))
    );
    const newY = Math.max(
      topM,
      Math.min(Math.max(topM, vpH - startH - EDGE_MARGIN), Math.round(startY + dy))
    );
    return { newX, newY, newW: startW, newH: startH, mode, dir, movedDist, snapZone: "", tileMode: "custom" };
  }

  let newX = startX;
  let newY = startY;
  let newW = startW;
  let newH = startH;

  if (dir.includes("e")) {
    const maxW = Math.max(minW, maxRight - startX);
    newW = Math.max(minW, Math.min(maxW, Math.round(startW + dx)));
  }

  if (dir.includes("s")) {
    const maxH = Math.max(minH, maxBottom - startY);
    newH = Math.max(minH, Math.min(maxH, Math.round(startH + dy)));
  }

  if (dir.includes("w")) {
    const rightEdge = Math.min(maxRight, startX + startW);
    const maxW = Math.max(minW, rightEdge - EDGE_MARGIN);
    newW = Math.max(minW, Math.min(maxW, Math.round(startW - dx)));
    newX = Math.max(EDGE_MARGIN, Math.round(rightEdge - newW));
  }

  if (dir.includes("n")) {
    const bottomEdge = Math.min(maxBottom, startY + startH);
    const maxH = Math.max(minH, bottomEdge - topM);
    newH = Math.max(minH, Math.min(maxH, Math.round(startH - dy)));
    newY = Math.max(topM, Math.round(bottomEdge - newH));
  }

  return { newX, newY, newW, newH, mode, dir, movedDist, snapZone: "", tileMode: "custom" };
}

export function renderResizer(view, _cx) {
  const t = theme() ?? {};
  const p = props() ?? {};
  const overlayId = p.overlay || "";
  const accent = t.accent || "#e8aa4c";
  const snapColor = t.done || "#5ad6ba";

  const shiftHeld = Boolean(view._resizerShift);
  const { newX, newY, newW, newH, mode, dir, movedDist, snapZone } = computePreviewRect(
    view,
    p,
    null,
    shiftHeld
  );

  const cancel = () => {
    if (overlayId) {
      try {
        closeOverlay(overlayId);
      } catch (_err) {
        // Ignore already-closed overlay
      }
    }
  };

  const commit = (overridePos = null, modShift = false) => {
    const finalRect = computePreviewRect(view, p, overridePos, Boolean(modShift || view._resizerShift));
    cancel();
    if (!p.targetId) return;
    if (finalRect.movedDist < MOVE_THRESHOLD) return;
    if (finalRect.mode === "move") {
      applyWindowMove(
        p.winKind || "terminal",
        p.targetId,
        finalRect.newX,
        finalRect.newY,
        finalRect.newW,
        finalRect.newH,
        p.targetOverlayId || null,
        {
          snapped: Boolean(finalRect.snapZone),
          tileMode: finalRect.tileMode || "custom",
        }
      );
    } else {
      applyWindowResize(
        p.winKind || "terminal",
        p.targetId,
        finalRect.newX,
        finalRect.newY,
        finalRect.newW,
        finalRect.newH,
        p.targetOverlayId || null
      );
    }
  };

  const showWireframe = movedDist >= MOVE_THRESHOLD;
  const isSnap = Boolean(snapZone);
  const outlineCol = isSnap ? snapColor : accent;
  const badgeText = isSnap
    ? snapZone === "left"
      ? "SNAP LEFT  ·  50%"
      : snapZone === "right"
        ? "SNAP RIGHT  ·  50%"
        : "SNAP FULL"
    : mode === "move"
      ? `${newX}, ${newY}`
      : `${newW} × ${newH}`;

  let root = div()
    .id("orrery-resizer-capture")
    .relative()
    .size_full()
    .bg(CLEAR)
    .on_scroll_wheel((_e, c) => c.stop_propagation())
    .on_size_change((sz, c) => {
      if (sz && sz.width > 120 && sz.height > 120) {
        const uz = getUiZoom();
        view.vpW = Math.max(480, Math.round(sz.width / uz));
        view.vpH = Math.max(320, Math.round(sz.height / uz));
        view._measured = true;
        c?.notify?.();
      }
    })
    .on_mouse_down("left", (_e, c) => {
      c.stop_propagation();
      if (Date.now() - (view.resizerOpenedAt || 0) > 140) {
        cancel();
      }
    })
    .on_mouse_down("right", (_e, c) => {
      c.stop_propagation();
      cancel();
    })
    .on_mouse_move((e, c) => {
      if (e?.position) {
        view.curMouseX = windowToLayout(e.position.x);
        view.curMouseY = windowToLayout(e.position.y);
        view._resizerShift = Boolean(e?.modifiers?.shift);
        c.notify();
      }
    })
    .on_mouse_up("left", (e, c) => {
      c.stop_propagation();
      const pos = e?.position
        ? { x: windowToLayout(e.position.x), y: windowToLayout(e.position.y) }
        : null;
      commit(pos, Boolean(e?.modifiers?.shift));
    })
    .on_key_down((e, c) => {
      if (e?.key === "escape" || e?.keystroke === "escape") {
        c.stop_propagation();
        cancel();
      } else if (e?.key === "enter" || e?.keystroke === "enter") {
        c.stop_propagation();
        commit();
      }
    })
    .when(showWireframe, (el) =>
      el.child(
        div()
          .id("orrery-resizer-wireframe")
          .absolute()
          .left(newX)
          .top(newY)
          .w(newW)
          .h(newH)
          .border_1()
          .border_color(outlineCol)
          .bg(withAlpha(outlineCol, isSnap ? "1A" : "10"))
          .child(
            div()
              .id("orrery-resizer-badge")
              .absolute()
              .right(8)
              .bottom(8)
              .px(8)
              .py(3)
              .bg(t.popover || "#111a2e")
              .border_1()
              .border_color(outlineCol)
              .font_family(MONO)
              .text_size(10)
              .line_height("14px")
              .font_bold()
              .text_color(outlineCol)
              .whitespace_nowrap()
              .child(badgeText)
          )
      )
    );

  root = applyCursor(root, mode, dir);
  return view.resizerFocus ? root.track_focus(view.resizerFocus) : root;
}
