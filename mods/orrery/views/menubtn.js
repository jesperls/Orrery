// Orrery Always-On-Top Bottom-Left Command Dock (`role: "menubtn"`, 68×32).
// Two-segment translucent obsidian plate raised above floating windows:
//   - Left  (`≡`) : Opens the always-on-top Launcher Menu (Alt+Space / Cmd+Shift+Space)
//                   Shows a subtle coral alert dot when any agent is blocked.
//   - Right (`+`) : Quick New Terminal in active space (Shift+click: Launch Agent dialog)

import { div } from "gpui-kit";
import { h_flex } from "gpui-base";
import { agents, spaces, theme, window as win } from "herdr";
import {
  CLEAR,
  dispatchCosmosAction,
  getViewportDims,
  isLauncherOpen,
  MONO,
  openLaunchAgentDialog,
  toggleLauncherPopup,
  withAlpha,
} from "../state.js";

function stopProp(_e, cx) {
  cx.stop_propagation();
}

export function renderMenubtn(_view, _cx) {
  const t = theme() ?? {};
  const open = isLauncherOpen();
  const accent = t.accent || "#e8aa4c";
  const blockedCount = (agents() || []).filter((a) => a?.status === "blocked").length;
  const allSpaces = spaces() || [];
  const activeSpace = allSpaces.find((sp) => sp.active) ?? allSpaces[0] ?? null;
  const isMac = (win()?.platform || "linux") === "macos";

  return h_flex()
    .id("orrery-menu-btn-root")
    .relative()
    .size_full()
    .items_center()
    .bg(withAlpha(t.chrome || "#0c1220", "EB"))
    .border_1()
    .border_color(
      open
        ? accent
        : blockedCount > 0
          ? withAlpha(t.blocked || "#f06850", "AA")
          : withAlpha(t.border || "#21304a", "DD")
    )
    // Stop propagation on mouse-down so this floating dock can NEVER be dragged
    .on_mouse_down("left", stopProp)
    .on_mouse_down("right", stopProp)
    .on_mouse_down("middle", stopProp)
    .child(
      h_flex()
        .id("orrery-menu-btn-trigger")
        .relative()
        .flex_1()
        .h_full()
        .items_center()
        .justify_center()
        .bg(open ? withAlpha(accent, "22") : CLEAR)
        .font_family(MONO)
        .text_size(14)
        .line_height("16px")
        .text_color(open ? accent : t.foreground || "#ebe6dc")
        .cursor_pointer()
        .hover((st) => st.bg(withAlpha(t.hover || "#1c2b47", "F2")).text_color(accent))
        .tooltip(
          blockedCount > 0
            ? `Menu (${isMac ? "Cmd+Shift+Space" : "Alt+Space"}) · ${blockedCount} agent${blockedCount === 1 ? "" : "s"} blocked`
            : `Spaces, Windows & Apps (${isMac ? "Cmd+Shift+Space" : "Alt+Space"})`
        )
        .on_mouse_down("left", stopProp)
        .on_mouse_down("right", stopProp)
        .on_mouse_down("middle", stopProp)
        .on_click((_e, c) => {
          c.stop_propagation();
          const vp = getViewportDims();
          toggleLauncherPopup(vp.w, vp.h, { fromClick: true });
          c.notify();
        })
        .child("≡")
        .when(blockedCount > 0, (el) =>
          el.child(
            div()
              .id("orrery-menu-btn-alert-dot")
              .absolute()
              .top(4)
              .right(4)
              .w(5)
              .h(5)
              .bg(t.blocked || "#f06850")
              .loop("opacity", { from: 0.35, to: 1.0, period: 750 })
          )
        )
    )
    .child(
      div()
        .flex_none()
        .w(1)
        .h(18)
        .bg(withAlpha(t.border || "#21304a", "CC"))
    )
    .child(
      h_flex()
        .id("orrery-menu-btn-new")
        .flex_1()
        .h_full()
        .items_center()
        .justify_center()
        .bg(CLEAR)
        .font_family(MONO)
        .text_size(14)
        .line_height("16px")
        .text_color(t.muted || "#8f9bb3")
        .cursor_pointer()
        .hover((st) => st.bg(withAlpha(t.hover || "#1c2b47", "F2")).text_color(accent))
        .tooltip(`New Terminal · Shift+click: Launch Agent (${isMac ? "Cmd+Shift+A" : "Alt+A"})`)
        .on_mouse_down("left", stopProp)
        .on_mouse_down("right", stopProp)
        .on_mouse_down("middle", stopProp)
        .on_click((e, c) => {
          c.stop_propagation();
          if (e?.modifiers?.shift) {
            openLaunchAgentDialog({ spaceId: activeSpace?.id || "" });
          } else {
            dispatchCosmosAction({ type: "spawn-terminal", spaceId: activeSpace?.id || "" });
          }
          c.notify();
        })
        .child("+")
    )
    .when(open, (el) =>
      el.child(
        div()
          .absolute()
          .bottom(0)
          .left(0)
          .w(34)
          .h(2)
          .bg(accent)
      )
    );
}
