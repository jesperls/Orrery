// Architectural 26px terminal pane header (`pane.header` in focus mode of layouts/orrery.json).
// Clean monospace hierarchy: status glyph, callsign (double-click to rename), cwd, branch,
// and minimalist split / zoom / close controls.

import { div } from "gpui-kit";
import { h_flex } from "gpui-base";
import { agents, home, panes, props, run, theme } from "herdr";
import {
  cleanAgentName,
  MONO,
  openRenameAgentDialog,
  statusColor,
  statusGlyph,
  terminalDisplayName,
  withAlpha,
} from "../state.js";

const CLOSE_RED = "#c43e2b";

function shortPath(cwd) {
  if (!cwd) return "";
  const norm = String(cwd).replace(/\\/g, "/");
  const homeDir = String(home?.() || "").replace(/\\/g, "/").replace(/\/+$/, "");
  const inHome = Boolean(homeDir) && (norm === homeDir || norm.startsWith(`${homeDir}/`));
  const display = inHome ? `~${norm.slice(homeDir.length)}` : norm;
  const parts = display.split("/").filter(Boolean);
  if (parts.length <= 2) return display;
  return `${inHome ? "~" : "…"}/${parts.slice(-2).join("/")}`;
}

function ctrl(id, label, tip, t, hoverColor, onClick, opts = {}) {
  const active = Boolean(opts.active);
  return h_flex()
    .id(id)
    .flex_none()
    .w(opts.w || 24)
    .h(20)
    .items_center()
    .justify_center()
    .font_family(MONO)
    .text_size(opts.size || 11)
    .line_height("14px")
    .when(active, (aEl) => aEl.font_bold().bg(withAlpha(t.accent || "#e8aa4c", "1F")))
    .text_color(active ? t.accent || "#e8aa4c" : t.muted || "#8f9bb3")
    .cursor_pointer()
    .hover((st) => st.bg(opts.hoverBg || t.hover || "#1c2b47").text_color(hoverColor))
    .tooltip(tip)
    .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
    .on_click((_e, cx) => {
      cx.stop_propagation();
      onClick();
    })
    .child(label);
}

export function renderPane(_cx) {
  const t = theme() ?? {};
  const p = props() ?? {};
  const info = (panes() || []).find((x) => x.pane === p.pane);
  if (!info) {
    return h_flex().size_full().bg(t.surface || "#0e1526");
  }

  const accent = t.accent || "#e8aa4c";
  const status = info.status;
  const ag = info.terminal ? (agents() || []).find((a) => a.address === info.terminal) || null : null;
  const sc = status ? statusColor(status, t) : info.focused ? accent : t.dim || "#54627d";
  const sg = status ? statusGlyph(status) : info.focused ? "›" : "·";

  const progName = cleanAgentName(info.program?.name || info.mod || "shell");
  const displayName = info.terminal ? terminalDisplayName(info.terminal, { pane: info }) : progName;
  const showProgTag = displayName.toLowerCase() !== progName.toLowerCase();
  const pathLabel = shortPath(info.cwd);
  const rawTitle = (info.title || "").trim();
  const showTitle =
    Boolean(rawTitle) &&
    rawTitle.toLowerCase() !== progName.toLowerCase() &&
    rawTitle.toLowerCase() !== displayName.toLowerCase() &&
    rawTitle !== info.cwd &&
    rawTitle !== pathLabel &&
    !rawTitle.endsWith(pathLabel.replace(/^~/, ""));

  return h_flex()
    .id(`orrery-pane-${info.pane}`)
    .size_full()
    .pl(10)
    .pr(4)
    .gap(8)
    .items_center()
    .justify_between()
    .bg(info.focused ? t.chrome || "#0c1220" : t.surface || "#0e1526")
    .border_b_1()
    .border_color(
      status === "blocked"
        ? withAlpha(t.blocked || "#f06850", "AA")
        : info.focused
          ? withAlpha(accent, "55")
          : withAlpha(t.border || "#21304a", "CC")
    )
    .on_click(() => run("pane.focus", { pane: info.pane }))
    .child(
      h_flex()
        .flex_1()
        .min_w(0)
        .gap(7)
        .items_center()
        .overflow_hidden()
        .child(
          div()
            .id(`orrery-ps-${info.pane}`)
            .flex_none()
            .font_family(MONO)
            .text_size(11)
            .line_height("14px")
            .font_bold()
            .text_color(sc)
            .when(status === "blocked" || status === "working", (el) =>
              el.loop("opacity", {
                from: status === "blocked" ? 0.35 : 0.6,
                to: 1.0,
                period: status === "blocked" ? 750 : 1700,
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
              .line_height("14px")
              .text_color(accent)
              .child("★")
          )
        )
        .child(
          div()
            .id(`orrery-pname-${info.pane}`)
            .flex_none()
            .font_family(MONO)
            .text_size(11)
            .line_height("14px")
            .when(info.focused, (fEl) => fEl.font_bold())
            .text_color(info.focused ? t.foreground || "#ebe6dc" : t.muted || "#8f9bb3")
            .whitespace_nowrap()
            .when(Boolean(info.terminal), (el) =>
              el
                .cursor_pointer()
                .tooltip("Double-click to rename")
                .on_click((e, cx) => {
                  if (e?.click_count >= 2) {
                    cx.stop_propagation();
                    openRenameAgentDialog({ addr: info.terminal, tabId: info.tab || "" });
                  }
                })
            )
            .child(displayName)
        )
        .when(showProgTag, (el) =>
          el.child(
            div()
              .flex_none()
              .font_family(MONO)
              .text_size(10)
              .line_height("14px")
              .text_color(t.dim || "#54627d")
              .whitespace_nowrap()
              .child(progName)
          )
        )
        .when(showTitle, (el) =>
          el.child(
            div()
              .min_w(0)
              .font_family(MONO)
              .text_size(10.5)
              .line_height("14px")
              .text_color(t.muted || "#8f9bb3")
              .truncate()
              .tooltip(rawTitle)
              .child(rawTitle)
          )
        )
        .when(Boolean(pathLabel), (el) =>
          el.child(
            div()
              .min_w(0)
              .font_family(MONO)
              .text_size(10.5)
              .line_height("14px")
              .text_color(t.dim || "#54627d")
              .truncate()
              .tooltip(info.cwd)
              .child(pathLabel)
          )
        )
        .when(Boolean(info.branch), (el) =>
          el.child(
            div()
              .flex_none()
              .font_family(MONO)
              .text_size(10.5)
              .line_height("14px")
              .text_color(t.done || "#5ad6ba")
              .whitespace_nowrap()
              .child(info.branch)
          )
        )
    )
    .child(
      h_flex()
        .flex_none()
        .gap(2)
        .items_center()
        .child(
          ctrl(`orrery-psr-${info.pane}`, "┃", "Split right", t, t.done || "#5ad6ba", () =>
            run("pane.split", { pane: info.pane, direction: "right" })
          )
        )
        .child(
          ctrl(`orrery-psd-${info.pane}`, "━", "Split down", t, t.done || "#5ad6ba", () =>
            run("pane.split", { pane: info.pane, direction: "down" })
          )
        )
        .when(Boolean(info.movable || info.zoomed), (zEl) =>
          zEl.child(
            ctrl(
              `orrery-pzm-${info.pane}`,
              info.zoomed ? "⊡" : "□",
              info.zoomed ? "Restore zoomed pane" : "Zoom pane",
              t,
              accent,
              () => run("pane.zoom", { pane: info.pane }),
              { active: Boolean(info.zoomed) }
            )
          )
        )
        .child(
          ctrl(
            `orrery-pcl-${info.pane}`,
            "×",
            "Close pane",
            t,
            "#ffffff",
            () => run("pane.close", { pane: info.pane }),
            { w: 26, size: 13, hoverBg: CLOSE_RED }
          )
        )
    );
}
