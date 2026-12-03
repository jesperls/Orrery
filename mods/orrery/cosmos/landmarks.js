// Orrery Cosmos — Static Celestial Landmarks (Outer Dark Ruins, Binary Star Pair, Pulsar Beacon, Obelisk Halo).
// Ambient landmarks never capture mouse_down so click-dragging anywhere over deep space always pans smoothly.
import { div } from "gpui-kit";
import { CLEAR, MONO, renderSculpture } from "../ascii.js";
import { SKY_REF_H, SKY_REF_W, SMALL_FONT } from "./palette.js";

// --- Layer 1A: Ancient Outer-Dark Landmarks (Far Beyond Home — Each With Bespoke Click Reaction!) ---
export function renderOuterDarkLandmarks(vpW, vpH, pal, fgX = 0, fgY = 0, z = 1.0, handlers = null, landmarkReact = null, simNow = Date.now()) {
  const els = [];
  const bg = pal.canvas;
  const now = simNow;
  const fMain = Math.max(4, 12.5 * z);
  const lhMain = `${Math.max(5, 15.5 * z).toFixed(2)}px`;
  const cull = 360 * z + 150;

  const wrapLandmark = (id, landmarkKey, wx, wy, sx, sy, opLo, opHi, period, art) => {
    const awake = Boolean(landmarkReact && landmarkReact[landmarkKey] > now);
    let node = div()
      .id(id)
      .absolute()
      .left(sx)
      .top(sy)
      .bg(CLEAR)
      .cursor_pointer()
      .on_click((_e, cx) => {
        cx.stop_propagation();
        handlers?.onLandmarkClick?.(landmarkKey, wx, wy, cx);
      });
    node = awake
      ? node.opacity(0.95)
      : node.loop("opacity", { from: opLo, to: opHi, period, easing: "ease-in-out" });
    return node.child(art);
  };

  // 1. The Leviathan Ribcage (NW Outer Dark) — colossal bleached-bone arches (transparent outer margins!)
  {
    const wx = -1460;
    const wy = -640;
    const sx = wx * z + fgX;
    const sy = wy * z + fgY;
    if (sx >= -cull && sx <= vpW + cull && sy >= -cull && sy <= vpH + cull) {
      const rows = [
        [
          { text: "       ", color: pal.voidDeep },
          { text: ".-'         '-.", color: pal.voidDeep },
          { text: "       ", color: pal.voidDeep },
        ],
        [
          { text: "    ", color: pal.voidRim },
          { text: ".─(   ", color: pal.voidRim, bg },
          { text: ".-'   '-.", color: pal.voidDeep, bg },
          { text: "   )─.", color: pal.voidRim, bg },
          { text: "    ", color: pal.voidRim },
        ],
        [
          { text: "  ", color: pal.voidBone },
          { text: ".(  (  ", color: pal.voidBone, bg },
          { text: "(    ", color: pal.voidRim, bg },
          {
            id: "orrery-landmark-lev-mote",
            frames: ["·", " ", "·", "."],
            framesMs: 2100,
            color: pal.voidBone,
            bg,
          },
          { text: "    )", color: pal.voidRim, bg },
          { text: "  )  ).", color: pal.voidBone, bg },
          { text: "  ", color: pal.voidBone },
        ],
        [
          { text: " ", color: pal.voidBone },
          { text: "(  (  ( ", color: pal.voidBone, bg },
          { text: "  .  :  .  ", color: pal.voidDeep, bg },
          { text: " )  )  )", color: pal.voidBone, bg },
          { text: " ", color: pal.voidBone },
        ],
        [
          { text: "  ", color: pal.voidRim },
          { text: "'(  (  ", color: pal.voidRim, bg },
          { text: "'    ·    '", color: pal.voidDeep, bg },
          { text: "  )  )'", color: pal.voidRim, bg },
          { text: "  ", color: pal.voidRim },
        ],
        [
          { text: "    ", color: pal.voidDeep },
          { text: "'─(   ", color: pal.voidDeep, bg },
          { text: "'-.   .-'", color: pal.voidDeep, bg },
          { text: "   )─'", color: pal.voidDeep, bg },
          { text: "    ", color: pal.voidDeep },
        ],
        [
          { text: "       ", color: pal.voidDeep },
          { text: "'-.         .-'", color: pal.voidDeep },
          { text: "       ", color: pal.voidDeep },
        ],
      ];
      const art = renderSculpture("orrery-landmark-leviathan-art", rows, {
        fontSize: fMain,
        lineHeight: lhMain,
        color: pal.voidRim,
      });
      els.push(wrapLandmark("orrery-landmark-leviathan", "leviathan-ruin", wx + 108, wy + 54, sx, sy, 0.36, 0.62, 11400, art));
    }
  }

  // 2. The Shattered Dyson Arc (NE Outer Dark) — broken brass/slate ring segments around a dead dot (open right gap!)
  {
    const wx = 2780;
    const wy = -480;
    const sx = wx * z + fgX;
    const sy = wy * z + fgY;
    if (sx >= -cull && sx <= vpW + cull && sy >= -cull && sy <= vpH + cull) {
      const rows = [
        [
          { text: "      ", color: pal.ringMid },
          { text: ".--===--..", color: pal.ringMid, bg },
          { text: "       ", color: pal.ringMid },
        ],
        [
          { text: "   ", color: pal.voidRim },
          { text: ".-'", color: pal.voidRim, bg },
          { text: "          ", color: pal.voidRim },
          { text: "'-.", color: pal.voidRim, bg },
          { text: "    ", color: pal.voidRim },
        ],
        [
          { text: "  ", color: pal.ringHi },
          { text: "/", color: pal.ringHi, bg },
          { text: "   .  ", color: pal.ringHi },
          {
            id: "orrery-landmark-dyson-weld",
            frames: ["·", "·", "·", "+", "✦", "·"],
            framesMs: 1650,
            color: pal.voidEmberHi,
          },
          { text: "         ", color: pal.voidDeep },
          { text: "\\", color: pal.voidDeep, bg },
          { text: "   ", color: pal.voidDeep },
        ],
        [
          { text: " ", color: pal.ringMid },
          { text: "(", color: pal.ringMid, bg },
          { text: "          ", color: pal.ringMid },
          { text: "◉", color: pal.voidBone, bg },
          { text: "          ", color: pal.voidDeep },
        ],
        [
          { text: "  ", color: pal.voidRim },
          { text: "\\", color: pal.voidRim, bg },
          { text: "               ", color: pal.voidRim },
          { text: ".'", color: pal.voidRim, bg },
          { text: "   ", color: pal.voidRim },
        ],
        [
          { text: "   ", color: pal.ringMid },
          { text: "'-.  ..---===--'", color: pal.ringMid, bg },
          { text: "    ", color: pal.ringMid },
        ],
      ];
      const art = renderSculpture("orrery-landmark-dyson-art", rows, {
        fontSize: fMain,
        lineHeight: lhMain,
        color: pal.voidRim,
      });
      els.push(wrapLandmark("orrery-landmark-dyson", "dyson", wx + 86, wy + 46, sx, sy, 0.42, 0.72, 9600, art));
    }
  }

  // 3. The Silent Array (SE Outer Dark) — lonely relay monolith blinking a single cold teal pulse
  {
    const wx = 2420;
    const wy = 1740;
    const sx = wx * z + fgX;
    const sy = wy * z + fgY;
    if (sx >= -cull && sx <= vpW + cull && sy >= -cull && sy <= vpH + cull) {
      const rows = [
        [
          { text: "     ", color: pal.voidDeep },
          {
            id: "orrery-landmark-array-pulse",
            frames: ["·", "·", "·", "◇", "◈", "◇", "·", "·"],
            framesMs: 820,
            color: pal.voidTealHi,
            bold: true,
          },
          { text: "     ", color: pal.voidDeep },
        ],
        [
          { text: "    ", color: pal.voidObeliskHi },
          { text: "/|\\", color: pal.voidObeliskHi, bg },
          { text: "    ", color: pal.voidObeliskHi },
        ],
        [
          { text: "   ", color: pal.voidObeliskMid },
          { text: "/ | \\", color: pal.voidObeliskMid, bg },
          { text: "   ", color: pal.voidObeliskMid },
        ],
        [
          { text: "     ", color: pal.voidObeliskHi },
          { text: "|", color: pal.voidObeliskHi, bg },
          { text: "     ", color: pal.voidObeliskHi },
        ],
        [
          { text: "   ", color: pal.voidRim },
          { text: "--|--", color: pal.voidRim, bg },
          { text: "   ", color: pal.voidRim },
        ],
        [
          { text: "     ", color: pal.voidObeliskMid },
          { text: "|", color: pal.voidObeliskMid, bg },
          { text: "     ", color: pal.voidObeliskMid },
        ],
        [
          { text: "   ", color: pal.voidDeep },
          { text: "__|__", color: pal.voidDeep, bg },
          { text: "   ", color: pal.voidDeep },
        ],
      ];
      const art = renderSculpture("orrery-landmark-array-art", rows, {
        fontSize: fMain,
        lineHeight: lhMain,
        color: pal.voidObeliskMid,
      });
      els.push(wrapLandmark("orrery-landmark-array", "array", wx + 41, wy + 54, sx, sy, 0.44, 0.74, 8800, art));
    }
  }

  // 4. The Drowned Astrolabe (SW Outer Dark) — tilted concentric ancient brass/slate rings around a dead core
  {
    const wx = -1380;
    const wy = 1540;
    const sx = wx * z + fgX;
    const sy = wy * z + fgY;
    if (sx >= -cull && sx <= vpW + cull && sy >= -cull && sy <= vpH + cull) {
      const rows = [
        [
          { text: "       ", color: pal.ringDim },
          { text: ".---===---.", color: pal.ringDim, bg },
          { text: "       ", color: pal.ringDim },
        ],
        [
          { text: "    ", color: pal.ringMid },
          { text: ".-'   ", color: pal.ringMid, bg },
          { text: ".---.", color: pal.voidRim, bg },
          { text: "   '-.", color: pal.ringMid, bg },
          { text: "    ", color: pal.ringMid },
        ],
        [
          { text: "  ", color: pal.ringHi },
          { text: ".'   .-'  ", color: pal.ringHi, bg },
          {
            id: "orrery-landmark-astro-top",
            frames: ["·", "+", "·", "◇"],
            framesMs: 1650,
            color: pal.voidTealHi,
            bg,
          },
          { text: "  '-.   '.", color: pal.ringHi, bg },
          { text: "  ", color: pal.ringHi },
        ],
        [
          { text: " ", color: pal.ringMid },
          { text: "(   (   (  ", color: pal.ringMid, bg },
          { text: "◉", color: pal.beacon, bg, bold: true },
          { text: "  )   )   )", color: pal.ringMid, bg },
          { text: " ", color: pal.ringMid },
        ],
        [
          { text: "  ", color: pal.ringDim },
          { text: "'.   '-.  ", color: pal.ringDim, bg },
          { text: "·", color: pal.voidRim, bg },
          { text: "  .-'   .'", color: pal.ringDim, bg },
          { text: "  ", color: pal.ringDim },
        ],
        [
          { text: "    ", color: pal.ringDim },
          { text: "'-.   ", color: pal.ringDim, bg },
          { text: "'---'", color: pal.voidDeep, bg },
          { text: "   .-'", color: pal.ringDim, bg },
          { text: "    ", color: pal.ringDim },
        ],
        [
          { text: "       ", color: pal.voidDeep },
          { text: "'---===---'", color: pal.voidDeep, bg },
          { text: "       ", color: pal.voidDeep },
        ],
      ];
      const art = renderSculpture("orrery-landmark-astrolabe-art", rows, {
        fontSize: fMain,
        lineHeight: lhMain,
        color: pal.ringMid,
      });
      els.push(wrapLandmark("orrery-landmark-astrolabe", "astrolabe", wx + 94, wy + 54, sx, sy, 0.40, 0.70, 10600, art));
    }
  }

  // 5. The Weeping Gate (Far North Outer Dark) — twin obsidian monolith pylons framing a flickering void veil
  {
    const wx = 860;
    const wy = -1080;
    const sx = wx * z + fgX;
    const sy = wy * z + fgY;
    if (sx >= -cull && sx <= vpW + cull && sy >= -cull && sy <= vpH + cull) {
      const rows = [
        [
          { text: "  ", color: pal.voidObeliskHi },
          { text: "/|\\", color: pal.voidObeliskHi, bg },
          { text: "  .---.  ", color: pal.voidDeep },
          { text: "/|\\", color: pal.voidObeliskHi, bg },
          { text: "  ", color: pal.voidObeliskHi },
        ],
        [
          { text: "  ", color: pal.voidObeliskHi },
          { text: "| |", color: pal.voidObeliskHi, bg },
          { text: " ", color: pal.voidDeep },
          {
            id: "orrery-landmark-gate-v0",
            frames: [" ░ · ░ ", " · ░ · ", " ░ ▒ ░ ", " · ░ · "],
            framesMs: 920,
            color: pal.voidRim,
            bg,
          },
          { text: " ", color: pal.voidDeep },
          { text: "| |", color: pal.voidObeliskMid, bg },
          { text: "  ", color: pal.voidObeliskMid },
        ],
        [
          { text: "  ", color: pal.voidObeliskMid },
          { text: "|:|", color: pal.voidObeliskMid, bg },
          { text: " ", color: pal.voidDeep },
          {
            id: "orrery-landmark-gate-v1",
            frames: [" · ▒ · ", " ░ ◈ ░ ", " · ▒ · ", " ░ · ░ "],
            framesMs: 1180,
            color: pal.voidTealHi,
            bg,
          },
          { text: " ", color: pal.voidDeep },
          { text: "|:|", color: pal.voidObeliskMid, bg },
          { text: "  ", color: pal.voidObeliskMid },
        ],
        [
          { text: "  ", color: pal.voidObeliskHi },
          { text: "| |", color: pal.voidObeliskHi, bg },
          { text: " ", color: pal.voidDeep },
          {
            id: "orrery-landmark-gate-v2",
            frames: [" ░ · ░ ", " ▒ ░ ▒ ", " · ░ · ", " ░ · ░ "],
            framesMs: 1040,
            color: pal.voidRim,
            bg,
          },
          { text: " ", color: pal.voidDeep },
          { text: "| |", color: pal.voidObeliskMid, bg },
          { text: "  ", color: pal.voidObeliskMid },
        ],
        [
          { text: "  ", color: pal.voidObeliskMid },
          { text: "|_|", color: pal.voidObeliskMid, bg },
          { text: "  '---'  ", color: pal.voidDeep },
          { text: "|_|", color: pal.voidDeep, bg },
          { text: "  ", color: pal.voidDeep },
        ],
        [
          { text: " ", color: pal.voidDeep },
          { text: "/___\\", color: pal.voidDeep, bg },
          { text: "       ", color: pal.voidDeep },
          { text: "/___\\", color: pal.voidDeep, bg },
          { text: " ", color: pal.voidDeep },
        ],
      ];
      const art = renderSculpture("orrery-landmark-gate-art", rows, {
        fontSize: fMain,
        lineHeight: lhMain,
        color: pal.voidObeliskMid,
      });
      els.push(wrapLandmark("orrery-landmark-gate", "gate", wx + 71, wy + 46, sx, sy, 0.42, 0.72, 9200, art));
    }
  }

  // 6. The Derelict Ark (Far East Outer Dark) — colossal broken cathedral-ship drifting with one dying bridge lamp
  {
    const wx = 2960;
    const wy = 920;
    const sx = wx * z + fgX;
    const sy = wy * z + fgY;
    if (sx >= -cull && sx <= vpW + cull && sy >= -cull && sy <= vpH + cull) {
      const rows = [
        [
          { text: "        ", color: pal.lunarMid },
          { text: ".-===--..", color: pal.lunarMid, bg },
          { text: "            ", color: pal.lunarMid },
        ],
        [
          { text: "    ", color: pal.lunarHi },
          { text: ".-'/  ", color: pal.lunarHi, bg },
          { text: "||  ||", color: pal.voidRim, bg },
          { text: "  \\--._", color: pal.lunarMid, bg },
          { text: "      ", color: pal.lunarMid },
        ],
        [
          { text: "  ", color: pal.lunarHi },
          { text: "<===[ ", color: pal.lunarHi, bg },
          { text: "===", color: pal.lunarMid, bg },
          {
            id: "orrery-landmark-ark-lamp",
            frames: ["*", "*", "·", " ", "·", "*"],
            framesMs: 1240,
            color: pal.beacon,
            bg,
            bold: true,
          },
          { text: "====", color: pal.lunarMid, bg },
          { text: " / / ", color: pal.voidDeep },
          { text: "===--..", color: pal.lunarShade, bg },
          { text: " ", color: pal.lunarShade },
        ],
        [
          { text: "    ", color: pal.lunarMid },
          { text: "'-.\\  ", color: pal.lunarMid, bg },
          { text: "||  ||", color: pal.voidDeep, bg },
          { text: "  /--'", color: pal.lunarShade, bg },
          { text: "   '·  ", color: pal.lunarShade },
        ],
        [
          { text: "        ", color: pal.lunarShade },
          { text: "'-===--''", color: pal.lunarShade, bg },
          { text: "            ", color: pal.lunarShade },
        ],
      ];
      const art = renderSculpture("orrery-landmark-ark-art", rows, {
        fontSize: fMain,
        lineHeight: lhMain,
        color: pal.lunarMid,
      });
      els.push(wrapLandmark("orrery-landmark-ark", "ark", wx + 108, wy + 38, sx, sy, 0.40, 0.68, 10900, art));
    }
  }

  return els;
}

// --- Layer 1 (Unified World Space): Deep-Space Phenomena & Cosmic-Horror Anomalies ---

export function renderBinaryStarPair(vpW, vpH, pal, fgX = 0, fgY = 0, z = 1.0, simNow = Date.now()) {
  const cx = SKY_REF_W * 0.54 * z + fgX;
  const cy = SKY_REF_H * 0.11 * z + fgY;
  if (cx < -80 || cx > vpW + 80 || cy < -60 || cy > vpH + 60) return [];
  const fSmall = Math.max(3.5, SMALL_FONT * z);
  const lhSmallNum = Math.max(4.5, 13 * z);
  const lhSmall = `${lhSmallNum.toFixed(2)}px`;
  const halfW = fSmall * 0.3;
  const halfH = lhSmallNum * 0.5;
  const rx = 22 * z;
  const ry = 9 * z;

  const barycenter = div()
    .id("orrery-binary-barycenter")
    .absolute()
    .left(cx - halfW)
    .top(cy - halfH)
    .opacity(0.32)
    .font_family(MONO)
    .text_size(fSmall)
    .line_height(lhSmall)
    .text_color(pal.starMid)
    .bg(CLEAR)
    .child("·");

  // At 100% live zoom, run natively on GPUI's animation loop (zero JS stutter, never freezes on click/drag!)
  if (z >= 0.99) {
    const buildStar = (id, frames, ms, col, bold, dir) => {
      let glyph = div()
        .id(`${id}-g`)
        .font_family(MONO)
        .text_size(fSmall)
        .line_height(lhSmall)
        .text_color(col)
        .bg(CLEAR)
        .frames(frames, ms);
      if (bold) glyph = glyph.font_bold();
      return div()
        .id(id)
        .absolute()
        .left(cx - halfW)
        .top(cy - halfH)
        .bg(CLEAR)
        .child(
          div()
            .id(`${id}-lx`)
            .relative()
            .bg(CLEAR)
            .loop("left", { from: -22 * dir, to: 22 * dir, period: 9600, easing: "ease-in-out" })
            .child(
              div()
                .id(`${id}-ly`)
                .relative()
                .bg(CLEAR)
                .loop("top", { from: -9 * dir, to: 9 * dir, period: 6700, easing: "ease-in-out" })
                .child(glyph)
            )
        );
    };
    return [
      barycenter,
      buildStar("orrery-binary-gold", ["*", "✦", "*", "+"], 1450, pal.binaryGold, true, 1),
      buildStar("orrery-binary-blue", ["o", "◇", "o", "·"], 1820, pal.binaryBlue, false, -1),
    ];
  }

  // While zoomed out, smoothly counter-orbit on a clean scaled ellipse
  const ang = (simNow / 9600) * Math.PI * 2;
  const gx = Math.cos(ang) * rx;
  const gy = Math.sin(ang) * ry;

  return [
    barycenter,
    div()
      .id("orrery-binary-gold")
      .absolute()
      .left(cx + gx - halfW)
      .top(cy + gy - halfH)
      .font_family(MONO)
      .text_size(fSmall)
      .line_height(lhSmall)
      .font_bold()
      .text_color(pal.binaryGold)
      .bg(CLEAR)
      .frames(["*", "✦", "*", "+"], 1450),
    div()
      .id("orrery-binary-blue")
      .absolute()
      .left(cx - gx - halfW)
      .top(cy - gy - halfH)
      .font_family(MONO)
      .text_size(fSmall)
      .line_height(lhSmall)
      .text_color(pal.binaryBlue)
      .bg(CLEAR)
      .frames(["o", "◇", "o", "·"], 1820),
  ];
}

export function renderPulsarBeacon(vpW, vpH, pal, fgX = 0, fgY = 0, z = 1.0) {
  const px = SKY_REF_W * 0.48 * z + fgX;
  const py = SKY_REF_H * 0.82 * z + fgY;
  if (px < -80 || px > vpW + 80 || py < -60 || py > vpH + 60) return null;
  const fSmall = Math.max(3.5, SMALL_FONT * z);
  const lhSmallNum = Math.max(4.5, 13 * z);
  const lhSmall = `${lhSmallNum.toFixed(2)}px`;
  const halfW = 7 * fSmall * 0.3;
  const halfH = 3 * lhSmallNum * 0.5;

  // 3-row rotating twin-jet relativistic pulsar lighthouse (`/`, `|`, `\`, `─`)
  const rows = [
    [
      {
        id: "orrery-pulsar-r0",
        frames: ["    /  ", "   |   ", "  \\    ", "       ", "    ·  ", "       "],
        framesMs: 420,
        color: pal.starCool,
      },
    ],
    [
      {
        id: "orrery-pulsar-r1",
        frames: ["  ·✦·  ", "  ·+·  ", "  ·✦·  ", " ─═✦═─ ", "  ·+·  ", "   ·   "],
        framesMs: 420,
        color: pal.pulsar,
        bold: true,
      },
    ],
    [
      {
        id: "orrery-pulsar-r2",
        frames: ["  /    ", "   |   ", "    \\  ", "       ", "  ·    ", "       "],
        framesMs: 420,
        color: pal.starCool,
      },
    ],
  ];

  const art = renderSculpture("orrery-pulsar-art", rows, {
    fontSize: fSmall,
    lineHeight: lhSmall,
    color: pal.pulsar,
  });

  return div()
    .id("orrery-pulsar-beacon")
    .absolute()
    .left(px - halfW)
    .top(py - halfH)
    .bg(CLEAR)
    .loop("opacity", { from: 0.32, to: 0.90, period: 2520, easing: "ease-in-out" })
    .child(art);
}

export function renderObeliskHalo(vpW, vpH, pal, fgX = 0, fgY = 0, z = 1.0, handlers = null, landmarkReact = null, simNow = Date.now()) {
  const bg = pal.canvas;
  const now = simNow;
  const awake = Boolean(landmarkReact && landmarkReact.obelisk > now);
  const obFont = Math.max(3.5, 12 * z);
  const obLHNum = Math.max(4.5, 15 * z);
  const obLH = `${obLHNum.toFixed(2)}px`;
  const monoW = 7 * obFont * 0.6;
  const monoH = 9 * obLHNum;
  const cx = -210 * z + fgX;
  const cy = SKY_REF_H * 0.84 * z + fgY;
  const cull = 120 * z + 80;
  if (cx < -cull || cx > vpW + cull || cy < -cull || cy > vpH + cull) return [];
  const ox = cx - monoW / 2;
  const oy = cy - monoH / 2;

  const obeliskRows = [
    [
      { text: "  ", color: pal.voidDeep },
      { text: "/|", color: awake ? pal.voidTealHi : pal.voidObeliskHi, bg },
      { text: "\\", color: pal.voidObeliskMid, bg },
      { text: "  ", color: pal.voidDeep },
    ],
    [
      { text: " ", color: pal.voidDeep },
      { text: "| ", color: awake ? pal.voidTealHi : pal.voidObeliskHi, bg },
      { text: "|", color: awake ? pal.voidTealHi : pal.voidDeep, bg },
      { text: " |", color: pal.voidObeliskMid, bg },
      { text: " ", color: pal.voidDeep },
    ],
    [
      { text: " ", color: pal.voidDeep },
      { text: "| ", color: pal.voidObeliskHi, bg },
      { text: ":", color: awake ? pal.voidTealGlow : pal.voidRim, bg },
      { text: " |", color: pal.voidObeliskMid, bg },
      { text: " ", color: pal.voidDeep },
    ],
    [
      { text: " ", color: pal.voidDeep },
      { text: "|_", color: pal.voidObeliskHi, bg },
      { text: "_", color: pal.voidObeliskMid, bg },
      { text: "_|", color: pal.voidObeliskMid, bg },
      { text: " ", color: pal.voidDeep },
    ],
    [
      { text: "  ", color: pal.voidDeep },
      { text: ".", color: awake ? pal.voidTealHi : pal.voidDeep },
      awake
        ? { text: "◈", color: pal.voidTealGlow, bold: true }
        : {
            id: "orrery-obelisk-gap",
            text: "·",
            color: pal.voidTealHi,
            pulse: { from: 0.20, to: 0.84, period: 5400, easing: "ease-in-out" },
          },
      { text: ".", color: awake ? pal.voidTealHi : pal.voidDeep },
      { text: "  ", color: pal.voidDeep },
    ],
    [
      { text: " ", color: pal.voidDeep },
      { text: ".-", color: pal.voidObeliskHi, bg },
      { text: "-", color: pal.voidObeliskMid, bg },
      { text: "-.", color: pal.voidObeliskMid, bg },
      { text: " ", color: pal.voidDeep },
    ],
    [
      { text: " ", color: pal.voidDeep },
      { text: "| ", color: pal.voidObeliskHi, bg },
      { text: "|", color: awake ? pal.voidTealHi : pal.voidDeep, bg },
      { text: " |", color: pal.voidObeliskMid, bg },
      { text: " ", color: pal.voidDeep },
    ],
    [
      { text: " ", color: pal.voidDeep },
      { text: "| ", color: pal.voidObeliskHi, bg },
      { text: ":", color: awake ? pal.voidTealGlow : pal.voidRim, bg },
      { text: " |", color: pal.voidObeliskMid, bg },
      { text: " ", color: pal.voidDeep },
    ],
    [
      { text: "  ", color: pal.voidDeep },
      { text: "\\|", color: pal.voidObeliskMid, bg },
      { text: "/", color: pal.voidDeep, bg },
      { text: "  ", color: pal.voidDeep },
    ],
  ];

  const obeliskArt = renderSculpture("orrery-anomaly-obelisk-art", obeliskRows, {
    fontSize: obFont,
    lineHeight: obLH,
    color: pal.voidObeliskMid,
  });

  const useNativeLoop = z >= 0.99 && !awake;
  const floatOff = useNativeLoop ? 0 : Math.sin((now / (awake ? 3600 : 9800)) * Math.PI * 2) * (awake ? 4.5 : 2.5) * z;
  const obeliskInner = useNativeLoop
    ? div()
        .id("orrery-anomaly-obelisk-float")
        .relative()
        .bg(CLEAR)
        .loop("top", { from: -2.5, to: 2.5, period: 9800, easing: "ease-in-out" })
        .child(obeliskArt)
    : obeliskArt;
  const obeliskNode = div()
    .id("orrery-anomaly-obelisk")
    .absolute()
    .left(ox)
    .top(oy + floatOff)
    .bg(CLEAR)
    .cursor_pointer()
    .on_click((_e, cx) => {
      cx.stop_propagation();
      handlers?.onLandmarkClick?.("obelisk", -210, SKY_REF_H * 0.84, cx);
    })
    .child(obeliskInner);

  // 2 orbiting geometric shards flanking the fractured monolith — native 60/120Hz `.loop` when calm!
  const speedScale = awake ? 0.38 : 1.0;
  const shardSpecs = [
    { id: "orrery-obelisk-shard-0", rx: 46, ry: 22, dirX: 1, dirY: -1, periodX: 14200 * speedScale, periodY: 10800 * speedScale, color: awake ? pal.voidTealGlow : pal.voidBone },
    { id: "orrery-obelisk-shard-1", rx: 56, ry: 34, dirX: -1, dirY: 1, periodX: 17600 * speedScale, periodY: 12900 * speedScale, color: awake ? pal.voidTealHi : pal.voidRim },
  ];

  const shardFont = Math.max(3.5, SMALL_FONT * z);
  const shardLHNum = Math.max(4.5, 13 * z);
  const shardLH = `${shardLHNum.toFixed(2)}px`;
  const shardHalfW = shardFont * 0.3;
  const shardHalfH = shardLHNum * 0.5;
  const els = [obeliskNode];

  for (const sh of shardSpecs) {
    if (useNativeLoop) {
      els.push(
        div()
          .id(sh.id)
          .absolute()
          .left(cx - shardHalfW)
          .top(cy - shardHalfH)
          .bg(CLEAR)
          .child(
            div()
              .id(`${sh.id}-lx`)
              .relative()
              .bg(CLEAR)
              .loop("left", { from: -sh.rx * sh.dirX, to: sh.rx * sh.dirX, period: Math.round(sh.periodX), easing: "ease-in-out" })
              .child(
                div()
                  .id(`${sh.id}-ly`)
                  .relative()
                  .bg(CLEAR)
                  .loop("top", { from: -sh.ry * sh.dirY, to: sh.ry * sh.dirY, period: Math.round(sh.periodY), easing: "ease-in-out" })
                  .font_family(MONO)
                  .text_size(shardFont)
                  .line_height(shardLH)
                  .text_color(sh.color)
                  .child("◇")
              )
          )
      );
      continue;
    }
    const sxOff = Math.sin((now / sh.periodX) * Math.PI * 2) * sh.rx * sh.dirX * z;
    const syOff = Math.cos((now / sh.periodY) * Math.PI * 2) * sh.ry * sh.dirY * z;
    els.push(
      div()
        .id(sh.id)
        .absolute()
        .left(cx + sxOff - shardHalfW)
        .top(cy + syOff - shardHalfH)
        .font_family(MONO)
        .text_size(shardFont)
        .line_height(shardLH)
        .text_color(sh.color)
        .bg(CLEAR)
        .child(awake ? "◈" : "◇")
    );
  }

  return els;
}
