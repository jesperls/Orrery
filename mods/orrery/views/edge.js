// Orrery Flush Architectural 8-Way Window Border & Corner Resize Strip (`role: "edge"`).
// Mounted on all 4 sides (`EDGE_PX = 5px`) of every floating terminal, desktop app, and
// Scratchpad Note window in a seamless 3×3 native frame:
//   - Draws the reactive 1px outer window border directly so switching focus between floating
//     terminals updates the focus accent (or blocked coral) instantaneously with zero remount!
//   - Top strip & top `titleH` px of Left/Right strips match the titlebar chrome flush.
//   - Sides:
//       "top"    : [nw 14px] [n flex_1] [ne 14px]
//       "bottom" : [sw 14px] [s flex_1] [se 14px]
//       "left"   : [nw 10px] [w flex_1] [sw 10px]  (true 14×14 L-shaped corners)
//       "right"  : [ne 10px] [e flex_1] [se 10px]

import { div } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { agents, focused, openOverlay, props, theme } from "herdr";
import {
  attachPinch,
  bringWindowToFront,
  CLEAR,
  EDGE_PX,
  forwardWorldPinch,
  getWindowDimensions,
  windowToLayout,
  withAlpha,
} from "../state.js";

const CORNER = 14;
const SIDE_CORNER = 10;

function stopProp(_e, cx) {
  cx.stop_propagation();
}

function applyResizeCursor(el, dir) {
  if (dir === "nw" || dir === "se") return el.cursor_nwse_resize();
  if (dir === "ne" || dir === "sw") return el.cursor_nesw_resize();
  if (dir === "n" || dir === "s") return el.cursor_ns_resize();
  return el.cursor_ew_resize();
}

export function renderEdge(view, _cx) {
  const t = theme() ?? {};
  const p = props() ?? {};
  const side = p.side || "bottom";
  const winKind = p.winKind || "terminal";
  const targetId = p.targetId || "";
  const overlayId = p.overlay || "";
  const titleH = typeof p.titleH === "number" && p.titleH > 0 ? p.titleH : winKind === "terminal" ? 30 : 28;
  const liveFocused = winKind === "terminal" && targetId ? focused()?.terminal === targetId : Boolean(p.isFocused);
  const isFocused = Boolean(liveFocused);
  const ag = winKind === "terminal" && targetId ? (agents() || []).find((a) => a.address === targetId) || null : null;
  const isBlocked = ag?.status === "blocked";

  const accent = t.accent || "#e8aa4c";
  const hoverTint = withAlpha(accent, "38");
  const titleBg = isFocused ? t.chrome || "#0c1220" : t.surface || "#0e1526";
  const bodyBg = p.bodyBg === "surface" ? t.surface || "#0e1526" : t.background || "#080c16";
  const frameBorder = isBlocked
    ? t.blocked || "#f06850"
    : isFocused
      ? accent
      : winKind === "note"
        ? withAlpha(t.done || "#5ad6ba", "88")
        : t.border || "#21304a";
  const sepColor = isBlocked
    ? withAlpha(t.blocked || "#f06850", "BB")
    : isFocused
      ? withAlpha(accent, "55")
      : withAlpha(t.border || "#21304a", "CC");

  const startResize = (dir, zone, e, c) => {
    c.stop_propagation();
    if (targetId) {
      bringWindowToFront(winKind, targetId);
    }

    const mx = windowToLayout(e?.position?.x ?? 0);
    const my = windowToLayout(e?.position?.y ?? 0);
    const hasBounds = typeof e?.bounds?.x === "number" && typeof e?.bounds?.y === "number";
    const hasLocal =
      typeof e?.local_position?.x === "number" && typeof e?.local_position?.y === "number";
    const bx = hasBounds
      ? windowToLayout(e.bounds.x)
      : hasLocal
        ? mx - windowToLayout(e.local_position.x)
        : null;
    const by = hasBounds
      ? windowToLayout(e.bounds.y)
      : hasLocal
        ? my - windowToLayout(e.local_position.y)
        : null;

    const stored = getWindowDimensions(winKind, targetId, p.width, p.height);
    let curW = stored.width;
    let curH = stored.height;

    if ((side === "top" || side === "bottom") && view.edgeW > 120) {
      curW = Math.max(220, Math.round(view.edgeW));
    } else if ((side === "left" || side === "right") && view.edgeH > 120) {
      curH = Math.max(140, Math.round(view.edgeH + EDGE_PX * 2));
    }

    let winX = stored.rec?.x ?? 8;
    let winY = stored.rec?.y ?? 8;

    if (bx !== null && by !== null) {
      if (side === "top" || side === "bottom") {
        winY = side === "top" ? Math.round(by) : Math.round(by + EDGE_PX - curH);
        if (zone === "start") {
          winX = Math.round(bx);
        } else if (zone === "mid") {
          winX = Math.round(bx - CORNER);
        } else {
          winX = Math.round(bx + CORNER - curW);
        }
      } else {
        winX = side === "left" ? Math.round(bx) : Math.round(bx + EDGE_PX - curW);
        if (zone === "start") {
          winY = Math.round(by - EDGE_PX);
        } else if (zone === "mid") {
          winY = Math.round(by - EDGE_PX - SIDE_CORNER);
        } else {
          winY = Math.round(by + SIDE_CORNER + EDGE_PX - curH);
        }
      }
    }

    openOverlay({
      kind: "window",
      frame: "none",
      width: 1,
      height: 1,
      at: { x: 0, y: 0 },
      mod: "orrery",
      props: {
        role: "resizer",
        mode: "resize",
        dir,
        winKind,
        targetId,
        targetOverlayId: overlayId,
        winX: Math.max(0, winX),
        winY: Math.max(0, winY),
        startW: curW,
        startH: curH,
        startMouseX: mx,
        startMouseY: my,
      },
    });
  };

  const makeZone = (idSuffix, dir, zone, horizontal) => {
    let el = div()
      .id(`orrery-edge-${side}-${idSuffix}-${winKind}-${targetId || "w"}`)
      .bg(CLEAR)
      .hover((st) => st.bg(hoverTint))
      .on_mouse_down("left", (e, c) => startResize(dir, zone, e, c));

    if (horizontal) {
      el = zone === "mid" ? el.flex_1().h_full() : el.flex_none().w(CORNER).h_full();
    } else {
      el = zone === "mid" ? el.flex_1().w_full() : el.flex_none().w_full().h(SIDE_CORNER);
    }
    return applyResizeCursor(el, dir);
  };

  const onSizeChange = (sz) => {
    if (!sz) return;
    if (sz.width > 0) view.edgeW = windowToLayout(sz.width);
    if (sz.height > 0) view.edgeH = windowToLayout(sz.height);
  };

  if (side === "top") {
    return attachPinch(
      h_flex()
        .id(`orrery-edge-top-${winKind}-${targetId || "w"}`)
        .size_full()
        .bg(titleBg)
        .border_t_1()
        .border_l_1()
        .border_r_1()
        .border_color(frameBorder)
        .on_mouse_down("left", stopProp)
        .on_mouse_down("right", stopProp)
        .on_mouse_down("middle", stopProp)
        .on_size_change(onSizeChange)
        .child(makeZone("nw", "nw", "start", true))
        .child(makeZone("n", "n", "mid", true))
        .child(makeZone("ne", "ne", "end", true)),
      forwardWorldPinch
    );
  }

  if (side === "bottom") {
    return attachPinch(
      h_flex()
        .id(`orrery-edge-bot-${winKind}-${targetId || "w"}`)
        .size_full()
        .bg(bodyBg)
        .border_b_1()
        .border_l_1()
        .border_r_1()
        .border_color(frameBorder)
        .on_mouse_down("left", stopProp)
        .on_mouse_down("right", stopProp)
        .on_mouse_down("middle", stopProp)
        .on_size_change(onSizeChange)
        .child(makeZone("sw", "sw", "start", true))
        .child(makeZone("s", "s", "mid", true))
        .child(makeZone("se", "se", "end", true)),
      forwardWorldPinch
    );
  }

  // Left & Right strips paint the reactive 1px outer vertical border plus the top `titleH` px
  // with `titleBg` + `1px` hairline separator so the titlebar spans 100% flush edge-to-edge!
  const isLeft = side === "left";
  let sideRoot = div()
    .id(`orrery-edge-${side}-${winKind}-${targetId || "w"}`)
    .relative()
    .size_full()
    .bg(bodyBg);
  sideRoot = isLeft ? sideRoot.border_l_1().border_color(frameBorder) : sideRoot.border_r_1().border_color(frameBorder);

  return attachPinch(
    sideRoot
      .on_mouse_down("left", stopProp)
      .on_mouse_down("right", stopProp)
      .on_mouse_down("middle", stopProp)
      .on_size_change(onSizeChange)
      .child(
        div()
          .absolute()
          .top(0)
          .left(0)
          .right(0)
          .h(titleH)
          .bg(titleBg)
          .border_b_1()
          .border_color(sepColor)
      )
      .child(
        v_flex()
          .absolute()
          .top(0)
          .left(0)
          .right(0)
          .bottom(0)
          .bg(CLEAR)
          .child(makeZone(isLeft ? "nw" : "ne", isLeft ? "nw" : "ne", "start", false))
          .child(makeZone(isLeft ? "w" : "e", isLeft ? "w" : "e", "mid", false))
          .child(makeZone(isLeft ? "sw" : "se", isLeft ? "sw" : "se", "end", false))
      ),
    forwardWorldPinch
  );
}
