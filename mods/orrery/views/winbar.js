// Orrery Architectural Floating Terminal Titlebar (`role: "winbar"`, 30px).
// Flush with outer 1px window frame via `edge.js`:
//   - Left drag anywhere : Immediate 60fps move + edge-snap via `resizer` (`mode: "move"`) — zero dropped drags!
//   - Double-click name  : Inline rename
//   - Double-click bar   : Full-screen Focus Mode (Alt+O / Cmd+Shift+U)
//   - Ctrl/Cmd+Scroll    : Scale this window smoothly (`55%..160%`); click scale pill to reset 100%
//   - Right-click        : Window menu (Minimize, Rename, Pin, Snap Left/Right, Maximize, Close)
//   - Right controls     : ─ (minimize) · □ (maximize) · × (close; 3s ×? confirm on active agents)

import { div } from "gpui-kit";
import { h_flex, Input, InputState } from "gpui-base";
import { agents, focused, openOverlay, panes, props, run, spaces, terminals, theme, window as win } from "herdr";
import {
  agentProgramName,
  closeAndEndTerminal,
  EDGE_PX,
  enterFocusMode,
  getCustomAgentName,
  getViewportDims,
  getWindowDimensions,
  getWindowScale,
  minimizeTerminalWindow,
  MONO,
  openContextPopup,
  readGitInfo,
  resetWindowScale,
  scaleWindowByFactor,
  setAgentCustomName,
  statusColor,
  statusGlyph,
  terminalDisplayName,
  withAlpha,
} from "../state.js";

const CLOSE_RED = "#c43e2b";
const FRAME_INSET = 1 + EDGE_PX; // 1px outer border + 4px flush edge strip

function stopProp(_e, cx) {
  cx.stop_propagation();
}

export function renderWinbar(view, _cx) {
  const t = theme() ?? {};
  const p = props() ?? {};
  const addr = p.terminal || "";
  const overlayId = p.overlay || null;

  const allAgents = agents() || [];
  const allTerms = terminals() || [];
  const allSpaces = spaces() || [];
  const allPanes = panes() || [];
  const foc = focused();
  const isFocused = Boolean(addr && foc?.terminal === addr);

  const ag = allAgents.find((a) => a.address === addr) ?? null;
  const term = allTerms.find((x) => x.address === addr) ?? null;
  const paneInfo = allPanes.find((x) => x.terminal === addr) ?? null;
  const spId = ag?.space || term?.space || null;
  const sp = (spId ? allSpaces.find((s) => s.id === spId) : allSpaces.find((s) => s.active)) ?? null;
  const gi = readGitInfo();

  const status = ag?.status || term?.status || paneInfo?.status || "idle";
  const sc = statusColor(status, t);
  const sg = statusGlyph(status);
  const isActiveAgent = Boolean(ag) && (status === "working" || status === "blocked");

  const label = terminalDisplayName(addr, { ag, term, pane: paneInfo, allSpaces });
  const progLabel = ag ? agentProgramName(ag) : "";
  const showProgTag = Boolean(progLabel && label.toLowerCase() !== progLabel.toLowerCase());
  const isEditingName = Boolean(view.editingInlineName && view.inlineNameInput);

  const finishInlineRename = (save, c) => {
    if (!view.editingInlineName) return;
    const inp = view.inlineNameInput;
    const nextVal = save && inp ? inp.value() : null;
    view._inlineClosing = true;
    view.editingInlineName = false;
    view.inlineNameInput = null;
    if (inp) {
      try {
        inp.release?.();
      } catch (_err) {
        // ignore
      }
    }
    view._inlineClosing = false;
    if (save && addr) {
      setAgentCustomName(addr, nextVal ?? "", { cx: c });
    }
    if (addr) {
      run("pane.focus", { terminal: addr });
    }
    c?.notify?.();
  };

  const startInlineRename = (c) => {
    if (!addr) return;
    view.lastTitleClickMs = 0;
    view.lastNameClickMs = 0;
    if (view.inlineNameInput) {
      try {
        view.inlineNameInput.release?.();
      } catch (_err) {
        // ignore
      }
      view.inlineNameInput = null;
    }
    const existing = getCustomAgentName(addr) || (showProgTag ? label : "");
    const inp = InputState.new({
      placeholder: progLabel || "name",
      value: existing,
    });
    if (existing.length > 0) {
      try {
        inp.set_selected_range({ start: 0, end: existing.length });
      } catch (_err) {
        // ignore
      }
    }
    inp.on("submit", (_ev, evCx) => {
      finishInlineRename(true, evCx);
    });
    inp.on("blur", (_ev, evCx) => {
      if (
        !view._inlineClosing &&
        view.editingInlineName &&
        Date.now() - (view._inlineStartedAt || 0) > 160
      ) {
        finishInlineRename(true, evCx);
      }
    });
    view._inlineStartedAt = Date.now();
    view.inlineNameInput = inp;
    view.editingInlineName = true;
    try {
      inp.focus();
    } catch (_err) {
      // ignore
    }
    if (c?.timer?.after) {
      view._trackTimer?.(
        c.timer.after(24, () => {
          if (!view._closed && view.editingInlineName && view.inlineNameInput === inp) {
            try {
              inp.focus();
            } catch (_err) {
              // ignore
            }
          }
        })
      );
    }
    c?.notify?.();
  };

  const spaceName = sp ? (sp.machine ? `${sp.machine}:${sp.name || "space"}` : sp.name || "space") : "";
  const branch =
    paneInfo?.branch ||
    (gi.spaceId && sp?.id === gi.spaceId && gi.branch) ||
    sp?.branch ||
    "";

  const scale = getWindowScale("terminal", addr);
  const scalePct = Math.round(scale * 100);
  const showScaleBadge = Math.abs(scalePct - 100) >= 3;

  const confirmingClose =
    view.confirmCloseAddr === addr &&
    typeof view.confirmCloseUntil === "number" &&
    Date.now() < view.confirmCloseUntil;

  const modKey = (win()?.platform || "linux") === "macos" ? "Cmd" : "Ctrl";

  const scheduleScale = (deltaY, c) => {
    const clampedDy = Math.max(-160, Math.min(160, deltaY));
    const step = Math.exp(clampedDy * 0.0018);
    view._pendingScaleFactor = (view._pendingScaleFactor || 1.0) * step;
    if (view._scaleTimer) {
      try {
        view._scaleTimer.cancel();
      } catch (_err) {
        // Ignore finished timer
      }
      view._scaleTimer = null;
    }
    if (c?.timer?.after) {
      view._scaleTimer = c.timer.after(110, () => {
        view._scaleTimer = null;
        const factor = view._pendingScaleFactor || 1.0;
        view._pendingScaleFactor = 1.0;
        scaleWindowByFactor("terminal", addr, factor, { overlayId });
      });
    } else {
      const factor = view._pendingScaleFactor || 1.0;
      view._pendingScaleFactor = 1.0;
      scaleWindowByFactor("terminal", addr, factor, { overlayId });
    }
  };

  // Launch full-screen resizer immediately on mouse-down so fast touchpad swipes NEVER lose drag capture!
  const beginDrag = (e, extraLeftOffset = 0) => {
    const mx = e?.position?.x ?? 0;
    const my = e?.position?.y ?? 0;
    const stored = getWindowDimensions("terminal", addr, 800, 600);
    const hasBounds = typeof e?.bounds?.x === "number" && typeof e?.bounds?.y === "number";
    const hasLocal =
      typeof e?.local_position?.x === "number" && typeof e?.local_position?.y === "number";
    const winX = hasBounds
      ? Math.max(0, Math.round(e.bounds.x - FRAME_INSET - extraLeftOffset))
      : hasLocal
        ? Math.max(0, Math.round(mx - e.local_position.x - FRAME_INSET - extraLeftOffset))
        : typeof stored.rec?.x === "number"
          ? stored.rec.x
          : Math.max(6, Math.round(mx - 120));
    const winY = hasBounds
      ? Math.max(0, Math.round(e.bounds.y - FRAME_INSET))
      : hasLocal
        ? Math.max(0, Math.round(my - e.local_position.y - FRAME_INSET))
        : typeof stored.rec?.y === "number"
          ? stored.rec.y
          : Math.max(6, Math.round(my - 15));

    openOverlay({
      kind: "window",
      frame: "none",
      width: 1,
      height: 1,
      at: { x: 0, y: 0 },
      mod: "orrery",
      props: {
        role: "resizer",
        mode: "move",
        winKind: "terminal",
        targetId: addr,
        targetOverlayId: overlayId,
        winX,
        winY,
        startW: stored.width,
        startH: stored.height,
        startMouseX: mx,
        startMouseY: my,
      },
    });
  };

  const winCtrl = (idKey, glyph, tip, opts, onClick) =>
    h_flex()
      .id(`orrery-wb-${idKey}-${addr || "t"}`)
      .flex_none()
      .w(opts.width || 30)
      .h_full()
      .items_center()
      .justify_center()
      .when(Boolean(opts.bg), (el) => el.bg(opts.bg))
      .font_family(MONO)
      .text_size(opts.size || 12)
      .line_height("15px")
      .when(Boolean(opts.bold), (el) => el.font_bold())
      .text_color(opts.color || t.muted || "#8f9bb3")
      .cursor_pointer()
      .hover((st) =>
        st
          .bg(opts.hoverBg || t.hover || "#1c2b47")
          .text_color(opts.hoverColor || t.foreground || "#ebe6dc")
      )
      .tooltip(tip)
      .on_mouse_down("left", stopProp)
      .on_mouse_down("right", stopProp)
      .on_mouse_down("middle", stopProp)
      .on_click((e, c) => {
        c.stop_propagation();
        onClick(e, c);
      })
      .child(glyph);

  const accent = t.accent || "#e8aa4c";
  const sepColor =
    status === "blocked"
      ? withAlpha(t.blocked || "#f06850", "BB")
      : isFocused
        ? withAlpha(accent, "55")
        : withAlpha(t.border || "#21304a", "CC");

  return h_flex()
    .id(`orrery-winbar-${addr || "term"}`)
    .size_full()
    .gap(6)
    .items_center()
    .justify_between()
    .bg(isFocused ? t.chrome || "#0c1220" : t.surface || "#0e1526")
    .border_b_1()
    .border_color(sepColor)
    .on_mouse_down("left", stopProp)
    .on_mouse_down("right", stopProp)
    .on_mouse_down("middle", stopProp)
    .on_scroll_wheel((e, c) => {
      const dy = typeof e?.delta?.y === "number" ? e.delta.y : 0;
      if (Math.abs(dy) < 0.01) return;
      c.stop_propagation();
      if (e?.modifiers?.control || e?.modifiers?.platform) {
        scheduleScale(dy, c);
      }
    })
    // Left: flush draggable titlebar region (starts at exact window x + FRAME_INSET)
    .child(
      h_flex()
        .id(`orrery-wb-title-${addr || "t"}`)
        .flex_1()
        .min_w(0)
        .h_full()
        .pl(8)
        .pr(4)
        .gap(6)
        .items_center()
        .overflow_hidden()
        .cursor_grab()
        .tooltip(`drag: move (edges snap) · double-click: focus mode · ${modKey.toLowerCase()}+scroll: scale · right-click: menu`)
        .on_mouse_down("left", (e, c) => {
          c.stop_propagation();
          if (!addr) return;
          if (!isFocused) {
            run("pane.focus", { terminal: addr });
          }
          const now = Date.now();
          const isDbl =
            e?.click_count === 2 ||
            (typeof view.lastTitleClickMs === "number" &&
              view.lastTitleClickMs > 0 &&
              now - view.lastTitleClickMs < 340);
          if (isDbl) {
            view.lastTitleClickMs = 0;
            enterFocusMode(addr);
            return;
          }
          view.lastTitleClickMs = now;
          beginDrag(e, 0);
        })
        .on_mouse_down("right", (e, c) => {
          c.stop_propagation();
          if (!addr) return;
          const vp = getViewportDims();
          openContextPopup({
            kind: "taskbar",
            targetKind: "terminal",
            targetId: addr,
            x: e?.position?.x,
            y: e?.position?.y,
            vpW: vp.w,
            vpH: vp.h,
          });
        })
        .child(
          div()
            .id(`orrery-wb-g-${addr || "t"}`)
            .flex_none()
            .font_family(MONO)
            .text_size(11)
            .line_height("15px")
            .font_bold()
            .text_color(isFocused || status === "blocked" ? sc : withAlpha(sc, "AA"))
            .when(status === "blocked" || status === "working", (bEl) =>
              bEl.loop("opacity", {
                from: status === "blocked" ? 0.32 : 0.58,
                to: 1.0,
                period: status === "blocked" ? 720 : 1700,
              })
            )
            .child(sg)
        )
        .when(Boolean(ag?.pinned), (pinEl) =>
          pinEl.child(
            div()
              .flex_none()
              .font_family(MONO)
              .text_size(10)
              .line_height("15px")
              .text_color(accent)
              .child("★")
          )
        )
        .when(isEditingName, (edEl) =>
          edEl.child(
            div()
              .id(`orrery-wb-edit-wrap-${addr || "t"}`)
              .flex_none()
              .w(156)
              .h(20)
              .on_mouse_down("left", stopProp)
              .on_mouse_down("right", stopProp)
              .on_mouse_down("middle", stopProp)
              .on_key_down((e, c) => {
                if (e?.key === "escape" || e?.keystroke === "escape") {
                  c.stop_propagation();
                  finishInlineRename(false, c);
                }
              })
              .child(
                Input.new(view.inlineNameInput)
                  .w_full()
                  .h_full()
                  .px(5)
                  .bg(t.background || "#080c16")
                  .border_1()
                  .border_color(accent)
                  .font_family(MONO)
                  .text_size(11)
                  .text_color(t.foreground || "#ebe6dc")
              )
          )
        )
        .when(!isEditingName, (lblEl) =>
          lblEl.child(
            div()
              .id(`orrery-wb-name-${addr || "t"}`)
              .min_w(0)
              .max_w(180)
              .px(2)
              .py(1)
              .font_family(MONO)
              .text_size(11)
              .line_height("15px")
              .when(isFocused, (fEl) => fEl.font_bold())
              .text_color(isFocused ? t.foreground || "#ebe6dc" : t.muted || "#8f9bb3")
              .truncate()
              .cursor_grab()
              .tooltip("Drag to move · Double-click name to rename")
              .on_mouse_down("left", (e, c) => {
                c.stop_propagation();
                if (!addr) return;
                if (!isFocused) {
                  run("pane.focus", { terminal: addr });
                }
                const now = Date.now();
                const isNameDbl =
                  e?.click_count === 2 ||
                  (typeof view.lastNameClickMs === "number" &&
                    view.lastNameClickMs > 0 &&
                    now - view.lastNameClickMs < 340);
                if (isNameDbl) {
                  view.lastNameClickMs = 0;
                  view.lastTitleClickMs = 0;
                  startInlineRename(c);
                  return;
                }
                view.lastNameClickMs = now;
                // Dragging from the title text works identically to dragging anywhere on the titlebar!
                const stored = getWindowDimensions("terminal", addr, 800, 600);
                const mx = e?.position?.x ?? 0;
                const my = e?.position?.y ?? 0;
                const winX =
                  typeof stored.rec?.x === "number" ? stored.rec.x : Math.max(6, Math.round(mx - 60));
                const winY =
                  typeof e?.bounds?.y === "number"
                    ? Math.max(0, Math.round(e.bounds.y - FRAME_INSET - 6))
                    : typeof stored.rec?.y === "number"
                      ? stored.rec.y
                      : Math.max(6, Math.round(my - 15));
                openOverlay({
                  kind: "window",
                  frame: "none",
                  width: 1,
                  height: 1,
                  at: { x: 0, y: 0 },
                  mod: "orrery",
                  props: {
                    role: "resizer",
                    mode: "move",
                    winKind: "terminal",
                    targetId: addr,
                    targetOverlayId: overlayId,
                    winX,
                    winY,
                    startW: stored.width,
                    startH: stored.height,
                    startMouseX: mx,
                    startMouseY: my,
                  },
                });
              })
              .child(label)
          )
        )
        .when(showProgTag, (pEl) =>
          pEl.child(
            div()
              .flex_none()
              .font_family(MONO)
              .text_size(10)
              .line_height("14px")
              .text_color(t.dim || "#54627d")
              .whitespace_nowrap()
              .child(progLabel)
          )
        )
        .when(Boolean(spaceName), (sEl) =>
          sEl
            .child(
              div()
                .flex_none()
                .font_family(MONO)
                .text_size(10)
                .line_height("15px")
                .text_color(t.dim || "#54627d")
                .child("·")
            )
            .child(
              div()
                .min_w(0)
                .font_family(MONO)
                .text_size(10.5)
                .line_height("15px")
                .text_color(isFocused ? t.muted || "#8f9bb3" : t.dim || "#54627d")
                .truncate()
                .child(spaceName)
            )
        )
        .when(Boolean(branch), (bEl) =>
          bEl.child(
            div()
              .flex_none()
              .max_w(130)
              .font_family(MONO)
              .text_size(10.5)
              .line_height("15px")
              .text_color(isFocused ? t.done || "#5ad6ba" : withAlpha(t.done || "#5ad6ba", "80"))
              .truncate()
              .child(branch)
          )
        )
        .when(status === "blocked", (blEl) =>
          blEl.child(
            div()
              .flex_none()
              .px(5)
              .py(1)
              .bg(withAlpha(t.blocked || "#f06850", "26"))
              .border_1()
              .border_color(withAlpha(t.blocked || "#f06850", "88"))
              .font_family(MONO)
              .text_size(9)
              .line_height("12px")
              .font_bold()
              .text_color(t.blocked || "#f06850")
              .whitespace_nowrap()
              .child("INPUT")
          )
        )
    )
    // Right: clickable scale badge (when != 100%) + minimal architectural ─ □ × controls
    .child(
      h_flex()
        .flex_none()
        .h_full()
        .items_center()
        .when(showScaleBadge, (el) =>
          el.child(
            h_flex()
              .id(`orrery-wb-scale-${addr || "t"}`)
              .flex_none()
              .px(5)
              .h(18)
              .mr(4)
              .items_center()
              .bg(withAlpha(accent, "20"))
              .border_1()
              .border_color(withAlpha(accent, "55"))
              .font_family(MONO)
              .text_size(9)
              .line_height("13px")
              .text_color(accent)
              .cursor_pointer()
              .hover((st) => st.bg(withAlpha(accent, "38")))
              .tooltip(`Window scale ${scalePct}% · ${modKey}+Scroll to adjust · Click to reset to 100%`)
              .on_mouse_down("left", stopProp)
              .on_mouse_down("right", stopProp)
              .on_mouse_down("middle", stopProp)
              .on_click((_e, c) => {
                c.stop_propagation();
                resetWindowScale("terminal", addr, { overlayId });
              })
              .child(`${scalePct}%`)
          )
        )
        .child(
          winCtrl(
            "min",
            "─",
            "Minimize window (re-open from planetoid or ≡ menu)",
            { size: 10, color: isFocused ? t.muted || "#8f9bb3" : t.dim || "#54627d" },
            () => minimizeTerminalWindow(addr, overlayId)
          )
        )
        .child(
          winCtrl(
            "max",
            "□",
            `Focus mode (${(win()?.platform || "linux") === "macos" ? "Cmd+Shift+U" : "Alt+O"})`,
            { size: 10.5, color: isFocused ? t.muted || "#8f9bb3" : t.dim || "#54627d" },
            () => enterFocusMode(addr)
          )
        )
        .child(
          winCtrl(
            "close",
            confirmingClose ? "×?" : "×",
            confirmingClose ? "Click again to end active agent" : "Close terminal",
            confirmingClose
              ? {
                  width: 36,
                  size: 11,
                  bold: true,
                  color: "#ffffff",
                  bg: CLOSE_RED,
                  hoverBg: CLOSE_RED,
                  hoverColor: "#ffffff",
                }
              : {
                  size: 13,
                  color: isFocused ? t.muted || "#8f9bb3" : t.dim || "#54627d",
                  hoverBg: CLOSE_RED,
                  hoverColor: "#ffffff",
                },
            (_e, c) => {
              if (isActiveAgent && !confirmingClose) {
                view.confirmCloseAddr = addr;
                view.confirmCloseUntil = Date.now() + 3000;
                if (view._confirmTimer) {
                  try {
                    view._confirmTimer.cancel();
                  } catch (_err) {
                    // Ignore finished timer
                  }
                  view._confirmTimer = null;
                }
                if (c?.timer?.after) {
                  view._confirmTimer = c.timer.after(3050, (asyncCx) => {
                    view._confirmTimer = null;
                    view.confirmCloseAddr = "";
                    view.confirmCloseUntil = 0;
                    asyncCx.notify();
                  });
                }
                c.notify();
                return;
              }
              if (view._confirmTimer) {
                try {
                  view._confirmTimer.cancel();
                } catch (_err) {
                  // Ignore finished timer
                }
                view._confirmTimer = null;
              }
              view.confirmCloseAddr = "";
              view.confirmCloseUntil = 0;
              closeAndEndTerminal(addr, overlayId);
            }
          )
        )
    );
}
