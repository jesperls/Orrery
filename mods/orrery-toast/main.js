// Orrery notification toast (`toast` in layouts/orrery.json).
// Architectural zero-radius obsidian slip with 2px status accent bar and clean × dismiss.

import { View, div } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { closeOverlay, layout, props, run, setShared, shared, theme } from "herdr";

const MONO = "JetBrains Mono";
const CLEAR = "#00000000";
const PENDING_ACTION_KEY = "orrery.pendingAction";

function withAlpha(hex, aa) {
  if (typeof hex !== "string" || !hex.startsWith("#") || hex.length < 7) {
    return CLEAR;
  }
  return `${hex.slice(0, 7)}${aa}`;
}

function isInCosmosMode() {
  const root = layout();
  return !root || root.active !== "focus";
}

function extractLoginCmd(text) {
  if (typeof text !== "string") return "";
  const m = text.match(/hc machine login [^\s"'`]+/);
  return m ? m[0] : "";
}

function levelInfo(level, t) {
  switch (level) {
    case "error":
      return { glyph: "!", color: t.blocked || "#f06850" };
    case "warning":
      return { glyph: "~", color: t.accent || "#e8aa4c" };
    case "success":
      return { glyph: "●", color: t.done || "#5ad6ba" };
    default:
      return { glyph: "◆", color: t.working || "#e8aa4c" };
  }
}

export default class OrreryToast extends View {
  init() {
    this.copied = false;
  }

  render(_cx) {
    const t = theme() ?? {};
    const p = props() ?? {};
    const st = levelInfo(p.level, t);
    const loginCmd = extractLoginCmd(p.body) || extractLoginCmd(p.title);

    return h_flex()
      .id("orrery-toast")
      .relative()
      .size_full()
      .bg(t.popover || "#111a2e")
      .border_1()
      .border_color(withAlpha(st.color, "77"))
      .overflow_hidden()
      .cursor_pointer()
      .hover((s) => s.bg(t.hover || "#1c2b47"))
      .on_click(() => {
        if (p.action?.name) {
          const termAddr = p.action.args?.terminal;
          if (
            isInCosmosMode() &&
            termAddr &&
            (p.action.name === "agent.focus" || p.action.name === "pane.focus")
          ) {
            const now = Date.now();
            const prev = shared(PENDING_ACTION_KEY);
            const queue = Array.isArray(prev)
              ? prev.filter((item) => item && now - (item.ts || 0) < 5000)
              : [];
            queue.push({ type: "focus-terminal-cosmos", addr: termAddr, ts: now });
            setShared(PENDING_ACTION_KEY, queue.slice(-16));
            run("orrery.run-action");
          } else {
            run(p.action.name, p.action.args ?? {});
          }
        }
        if (p.overlay) closeOverlay(p.overlay);
      })
      .child(
        div()
          .flex_none()
          .w(2)
          .h_full()
          .bg(st.color)
      )
      .child(
        h_flex()
          .flex_1()
          .min_w(0)
          .h_full()
          .px(11)
          .py(8)
          .gap(10)
          .items_center()
          .child(
            div()
              .id("orrery-toast-glyph")
              .flex_none()
              .font_family(MONO)
              .text_size(11)
              .line_height("16px")
              .font_bold()
              .text_color(st.color)
              .loop("opacity", { from: 0.45, to: 1.0, period: 1200 })
              .child(st.glyph)
          )
          .child(
            v_flex()
              .flex_1()
              .min_w(0)
              .gap(2)
              .child(
                div()
                  .font_family(MONO)
                  .text_size(11.5)
                  .line_height("16px")
                  .font_bold()
                  .text_color(t.foreground || "#ebe6dc")
                  .truncate()
                  .child(p.title || "transmission")
              )
              .when(Boolean(p.body), (el) =>
                el.child(
                  div()
                    .font_family(MONO)
                    .text_size(10.5)
                    .line_height("15px")
                    .text_color(t.muted || "#8f9bb3")
                    .truncate()
                    .tooltip(p.body)
                    .child(p.body)
                )
              )
          )
          .when(Boolean(loginCmd), (el) =>
            el.child(
              div()
                .id("orrery-toast-copy")
                .flex_none()
                .px(6)
                .py(2)
                .bg(withAlpha(t.accent || "#e8aa4c", "22"))
                .border_1()
                .border_color(withAlpha(t.accent || "#e8aa4c", "88"))
                .font_family(MONO)
                .text_size(10)
                .line_height("14px")
                .font_bold()
                .text_color(this.copied ? t.done || "#5ad6ba" : t.accent || "#e8aa4c")
                .cursor_pointer()
                .hover((s) => s.bg(withAlpha(t.accent || "#e8aa4c", "38")))
                .tooltip(`Copy: ${loginCmd}`)
                .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
                .on_click((_e, cx) => {
                  cx.stop_propagation();
                  cx.write_to_clipboard(loginCmd);
                  this.copied = true;
                  cx.notify();
                })
                .child(this.copied ? "copied" : "copy")
            )
          )
          .child(
            div()
              .id("orrery-toast-close")
              .flex_none()
              .px(5)
              .py(2)
              .font_family(MONO)
              .text_size(13)
              .line_height("16px")
              .text_color(t.dim || "#54627d")
              .cursor_pointer()
              .hover((s) => s.text_color(t.foreground || "#ebe6dc"))
              .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
              .on_click((_e, cx) => {
                cx.stop_propagation();
                if (p.overlay) closeOverlay(p.overlay);
              })
              .child("×")
          )
      );
  }
}
