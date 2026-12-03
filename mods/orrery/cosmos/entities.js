// Orrery Cosmos — Layer 1 Living Simulation Entities (Singularity, Anomalies, Physical Drifters, Leviathans, Scars & Encounters).
// All timestamps read from the unified director clock (`simNow`) so rendering stays deterministic and battery-friendly.
import { div } from "gpui-kit";
import { CLEAR, measureSculpture, MONO, renderSculpture } from "../ascii.js";
import { SMALL_FONT, TINY_FONT } from "./palette.js";

// Anomaly 1: The Wandering Singularity (Heavy Gravitational Predator — Accretion Flare, Hidden Eye, Clickable!)
export function renderBlackHole(vpW, vpH, pal, fgX = 0, fgY = 0, z = 1.0, entropy = {}, singularity = null, handlers = null, simNow = Date.now()) {
  const bg = pal.canvas;
  const now = simNow;
  const hasBlocked = Boolean(entropy?.hasBlocked);
  const isWorking = Boolean(entropy?.isWorking);
  const isFlaring = Boolean(singularity && typeof singularity.flareUntil === "number" && now < singularity.flareUntil);
  const eyeAwake = Boolean(singularity && typeof singularity.eyeUntil === "number" && now < singularity.eyeUntil);
  const cols = 29;
  const rowCount = 11;
  const bhFont = Math.max(3.5, 12 * z);
  const bhLHNum = Math.max(4.5, 15 * z);
  const bhLH = `${bhLHNum.toFixed(2)}px`;
  const bhW = cols * 7.2 * z;
  const bhH = rowCount * bhLHNum;
  const curX = singularity ? (singularity.curX ?? singularity.fromX ?? vpW * 0.76) : vpW * 0.76;
  const curY = singularity ? (singularity.curY ?? singularity.fromY ?? vpH * 0.22) : vpH * 0.22;
  const sx = curX * z + fgX;
  const sy = curY * z + fgY;
  const bhCull = Math.max(bhW, bhH) + 120 * z;
  if (sx < -bhCull || sx > vpW + bhCull || sy < -bhCull || sy > vpH + bhCull) return [];

  // Coprime frame cadences — accelerates violently when devouring a drifting asteroid/derelict!
  const innerMs = isFlaring ? 115 : hasBlocked ? 170 : isWorking ? 220 : 240;
  const outerMs = isFlaring ? 260 : hasBlocked ? 430 : 570;

  const emberOuter = isFlaring ? pal.voidDreadHi : hasBlocked ? pal.voidDread : pal.voidEmber;
  const emberMid = isFlaring ? "#f4c89a" : hasBlocked ? pal.voidDreadHi : pal.voidEmberHi;
  const emberCore = isFlaring ? "#fff0d6" : hasBlocked ? pal.voidDreadHi : pal.voidEmberGlow;
  const outerArcColor = isFlaring ? pal.voidEmberHi : hasBlocked ? pal.voidEmber : pal.voidRim;

  const rows = [
    [
      { text: "        ", color: pal.voidDeep },
      {
        id: "orrery-bh-outer-top",
        frames: [
          "  . - ~ - .  ",
          " . - ~ = - . ",
          "· . - ~ - . ·",
          "  ' · - · '  ",
          " . ~ - = - . ",
          "  . - = ~ .  ",
          " · - ~ - · . ",
        ],
        framesMs: outerMs,
        color: outerArcColor,
      },
      { text: "        ", color: pal.voidDeep },
    ],
    [
      { text: "     ", color: pal.voidDeep },
      { text: ".-'  ", color: pal.voidRim },
      {
        id: "orrery-bh-inner-top",
        frames: [
          ".-~===~-.",
          ".-=~~~=-.",
          ".~=====-.",
          ".-~~~==~.",
          ".=~---~=.",
        ],
        framesMs: innerMs,
        color: emberOuter,
        bg,
      },
      { text: "  '-.", color: pal.voidRim },
      { text: "     ", color: pal.voidDeep },
    ],
    [
      { text: "   ", color: pal.voidDeep },
      { text: ".'  ", color: pal.voidRim },
      {
        id: "orrery-bh-inner-tl",
        frames: ["/~", "/=", "/*", "/-", "/'"],
        framesMs: innerMs,
        color: emberMid,
        bg,
      },
      { text: "           ", color: pal.voidShadow, bg },
      {
        id: "orrery-bh-inner-tr",
        frames: ["-\\", "*\\", "=\\", "~\\", "'\\"],
        framesMs: innerMs,
        color: emberMid,
        bg,
      },
      { text: "  '.", color: pal.voidRim },
      { text: "   ", color: pal.voidDeep },
    ],
    [
      { text: " ", color: pal.voidDeep },
      {
        id: "orrery-bh-outer-ml",
        frames: [".~-~-", "-~-~=", "~-~=-", "=~-~.", "-.~-~", "~=-~-", ".~=~-"],
        framesMs: outerMs,
        color: outerArcColor,
      },
      {
        id: "orrery-bh-inner-ml",
        frames: ["=|", "~|", "*|", "-|", "#|"],
        framesMs: innerMs,
        color: emberMid,
        bg,
      },
      { text: "             ", color: pal.voidShadow, bg },
      {
        id: "orrery-bh-inner-mr",
        frames: ["|-", "|#", "|=", "|*", "|~"],
        framesMs: innerMs,
        color: emberMid,
        bg,
      },
      {
        id: "orrery-bh-outer-mr",
        frames: ["-~-~.", "=-~-~", "-=~-~", ".~-~=", "~-~.-", "-~-=~", "-~=~."],
        framesMs: outerMs,
        color: outerArcColor,
      },
      { text: " ", color: pal.voidDeep },
    ],
    [
      {
        id: "orrery-bh-disk-ul",
        frames: ["~=~==-", "-=~==~", "=~===-", "-~===~", "==~=-~", "~-==~=", "-==~=~"],
        framesMs: outerMs,
        color: pal.voidRim,
      },
      {
        id: "orrery-bh-photon-ul",
        frames: ["((", "(|", "(*", "(=", "(("],
        framesMs: innerMs,
        color: emberCore,
        bg,
        bold: true,
      },
      { text: "             ", color: pal.voidShadow, bg },
      {
        id: "orrery-bh-photon-ur",
        frames: ["))", "|)", "*)", "=)", "))"],
        framesMs: innerMs,
        color: emberCore,
        bg,
        bold: true,
      },
      {
        id: "orrery-bh-disk-ur",
        frames: ["-==~=~", "~==~=-", "-===~=", "~===~-", "~-=~==", "=~==-~", "~=~==-"],
        framesMs: outerMs,
        color: pal.voidRim,
      },
    ],
    [
      {
        id: "orrery-bh-eq-l",
        frames: ["~=~===-", "=~===~-", "-~=====", "==~==~-", "-=~===~"],
        framesMs: innerMs,
        color: hasBlocked ? pal.voidDreadHi : pal.voidBone,
        bold: true,
      },
      { text: "(", color: emberCore, bg, bold: true },
      eyeAwake
        ? {
            id: "orrery-bh-inner-eye",
            frames: ["   .──◉──.   ", "   (  ●  )   ", "   '──◉──'   "],
            framesMs: 220,
            color: pal.voidDreadHi,
            bg,
            bold: true,
          }
        : { text: "             ", color: pal.voidShadow, bg },
      { text: ")", color: emberCore, bg, bold: true },
      {
        id: "orrery-bh-eq-r",
        frames: ["-===~=~", "-~===~=", "=====~-", "-~==~==", "~===~=-"],
        framesMs: innerMs,
        color: hasBlocked ? pal.voidDreadHi : pal.voidBone,
        bold: true,
      },
    ],
    [
      {
        id: "orrery-bh-disk-ll",
        frames: ["-~===~", "=~===-", "-=~==~", "~=~==-", "-==~=~", "~-==~=", "==~=-~"],
        framesMs: outerMs,
        color: pal.voidRim,
      },
      {
        id: "orrery-bh-photon-ll",
        frames: ["(|", "((", "(=", "((", "(*"],
        framesMs: innerMs,
        color: emberCore,
        bg,
        bold: true,
      },
      { text: "             ", color: pal.voidShadow, bg },
      {
        id: "orrery-bh-photon-lr",
        frames: ["|)", "))", "=)", "))", "*)"],
        framesMs: innerMs,
        color: emberCore,
        bg,
        bold: true,
      },
      {
        id: "orrery-bh-disk-lr",
        frames: ["~===~-", "-===~=", "~==~=-", "-==~=~", "~=~==-", "=~==-~", "~-=~=="],
        framesMs: outerMs,
        color: pal.voidRim,
      },
    ],
    [
      { text: " ", color: pal.voidDeep },
      {
        id: "orrery-bh-outer-ll",
        frames: ["'~-~-", "-~-~'", "~-~='", "=~-~'", "-'~-~", "~=-~-", "'~=~-"],
        framesMs: outerMs,
        color: outerArcColor,
      },
      {
        id: "orrery-bh-inner-ll",
        frames: ["~|", "*|", "=|", "#|", "-|"],
        framesMs: innerMs,
        color: emberMid,
        bg,
      },
      { text: "             ", color: pal.voidShadow, bg },
      {
        id: "orrery-bh-inner-lr",
        frames: ["|=", "|~", "|*", "|-", "|#"],
        framesMs: innerMs,
        color: emberMid,
        bg,
      },
      {
        id: "orrery-bh-outer-lr",
        frames: ["-~-~'", "'-~-~", "'=~-~", "'~-~=", "~-~'-", "-~-=~", "-~=~'"],
        framesMs: outerMs,
        color: outerArcColor,
      },
      { text: " ", color: pal.voidDeep },
    ],
    [
      { text: "   ", color: pal.voidDeep },
      { text: "'.  ", color: pal.voidRim },
      {
        id: "orrery-bh-inner-bl",
        frames: ["\\.", "\\-", "\\*", "\\=", "\\~"],
        framesMs: innerMs,
        color: emberMid,
        bg,
      },
      { text: "           ", color: pal.voidShadow, bg },
      {
        id: "orrery-bh-inner-br",
        frames: ["./", "~/ ", "=/", "*/", "-/"].map((s) => s.slice(0, 2)),
        framesMs: innerMs,
        color: emberMid,
        bg,
      },
      { text: "  .'", color: pal.voidRim },
      { text: "   ", color: pal.voidDeep },
    ],
    [
      { text: "     ", color: pal.voidDeep },
      { text: "'-.  ", color: pal.voidRim },
      {
        id: "orrery-bh-inner-bot",
        frames: [
          "'-~===~-'",
          "'-=~~~=-'",
          "'~=====-'",
          "'-~~~==~'",
          "'=~---~='",
        ],
        framesMs: innerMs,
        color: emberOuter,
        bg,
      },
      { text: "  .-'", color: pal.voidRim },
      { text: "     ", color: pal.voidDeep },
    ],
    [
      { text: "        ", color: pal.voidDeep },
      {
        id: "orrery-bh-outer-bot",
        frames: [
          "  ' - ~ - '  ",
          " ' - ~ = - ' ",
          "· ' - ~ - ' ·",
          "  . · - · .  ",
          " ' ~ - = - ' ",
          "  ' - = ~ '  ",
          " · - ~ - · ' ",
        ],
        framesMs: outerMs,
        color: outerArcColor,
      },
      { text: "        ", color: pal.voidDeep },
    ],
  ];

  const sculpture = renderSculpture("orrery-anomaly-bh-art", rows, {
    fontSize: bhFont,
    lineHeight: bhLH,
    color: pal.voidRim,
  });

  const bhBody = div()
    .id("orrery-anomaly-bh-body")
    .absolute()
    .left(-bhW / 2)
    .top(-bhH / 2)
    .bg(CLEAR)
    .cursor_pointer()
    .on_click((_e, cx) => {
      cx.stop_propagation();
      handlers?.onSingularityClick?.(cx);
    })
    .loop("opacity", {
      from: isFlaring ? 0.94 : hasBlocked ? 0.80 : 0.72,
      to: 0.99,
      period: isFlaring ? 1200 : hasBlocked ? 4700 : 7900,
      easing: "ease-in-out",
    })
    .child(sculpture);

  // 4 trapped matter wisps traveling in unified world scale with the wandering Singularity
  const wispSpecs = [
    { ch: "·", color: emberCore, rx: 64, ry: 22, dirX: 1, dirY: -1, pX: 2310, pY: 1730, pOp: 1370 },
    { ch: "*", color: pal.voidBone, rx: 50, ry: 36, dirX: -1, dirY: 1, pX: 2890, pY: 2110, pOp: 1690 },
    { ch: "'", color: pal.voidRim, rx: 82, ry: 17, dirX: 1, dirY: 1, pX: 3410, pY: 1490, pOp: 1930 },
    { ch: "+", color: emberMid, rx: 42, ry: 30, dirX: -1, dirY: -1, pX: 1970, pY: 2630, pOp: 1180 },
  ];

  const wispFont = Math.max(3.5, SMALL_FONT * z);
  const wispLH = `${Math.max(4.5, 13 * z).toFixed(2)}px`;
  const groupChildren = [bhBody];
  for (let i = 0; i < wispSpecs.length; i++) {
    const w = wispSpecs[i];
    const speedScale = hasBlocked ? 0.78 : 1.0;

    if (z >= 0.99) {
      // Native 60/120Hz GPUI `.loop` orbits relative to the Singularity anchor (zero JS step stutter!)
      const glyph = div()
        .id(`orrery-bh-wisp-${i}-glyph`)
        .font_family(MONO)
        .text_size(wispFont)
        .line_height(wispLH)
        .text_color(w.color)
        .bg(CLEAR)
        .loop("opacity", {
          from: 0.12,
          to: 0.94,
          period: Math.round(w.pOp * speedScale),
          easing: "ease-in-out",
        })
        .child(w.ch);

      groupChildren.push(
        div()
          .id(`orrery-bh-wisp-${i}-anchor`)
          .absolute()
          .left(-4)
          .top(-7)
          .bg(CLEAR)
          .child(
            div()
              .id(`orrery-bh-wisp-${i}-lx`)
              .relative()
              .bg(CLEAR)
              .loop("left", {
                from: -w.rx * w.dirX,
                to: w.rx * w.dirX,
                period: Math.round(w.pX * speedScale),
                easing: "ease-in-out",
              })
              .child(
                div()
                  .id(`orrery-bh-wisp-${i}-ly`)
                  .relative()
                  .bg(CLEAR)
                  .loop("top", {
                    from: -w.ry * w.dirY,
                    to: w.ry * w.dirY,
                    period: Math.round(w.pY * speedScale),
                    easing: "ease-in-out",
                  })
                  .child(glyph)
              )
          )
      );
      continue;
    }

    const wxOff = Math.sin((now / (w.pX * speedScale)) * Math.PI * 2) * w.rx * w.dirX * z;
    const wyOff = Math.cos((now / (w.pY * speedScale)) * Math.PI * 2) * w.ry * w.dirY * z;

    groupChildren.push(
      div()
        .id(`orrery-bh-wisp-${i}-anchor`)
        .absolute()
        .left(wxOff - 4 * z)
        .top(wyOff - 7 * z)
        .font_family(MONO)
        .text_size(wispFont)
        .line_height(wispLH)
        .text_color(w.color)
        .bg(CLEAR)
        .loop("opacity", {
          from: 0.12,
          to: 0.94,
          period: Math.round(w.pOp * speedScale),
          easing: "ease-in-out",
        })
        .child(w.ch)
    );
  }

  return [
    div()
      .id("orrery-anomaly-bh-anchor")
      .absolute()
      .left(sx)
      .top(sy)
      .bg(CLEAR)
      .children(groupChildren),
  ];
}

// --- Dynamic Event-Driven Cosmic-Horror Anomalies (100% Unified World Space!) ---
// Positions `(curX, curY)` are smoothly interpolated in pure world space by `director.js`
// (zero GPUI `left`/`top` transitions!) so zooming shrinks/grows every horror rigidly with the world.

function wrapDynamicMotion(ev, child, { fgX = 0, fgY = 0, z = 1.0, onHover = null, width = 0, height = 0 } = {}) {
  const isSpawn = ev.phase === "spawn";
  const isExit = ev.phase === "exit";
  const opTarget = isSpawn || isExit ? 0 : ev.peakOpacity ?? 0.9;
  const opDur = isExit ? ev.fadeOutMs || 900 : ev.fadeInMs || 600;
  const opEasing = isExit ? "ease-in" : "ease-out";
  const wx = typeof ev.curX === "number" ? ev.curX : ev.x || 0;
  const wy = typeof ev.curY === "number" ? ev.curY : ev.y || 0;

  let opWrap = div()
    .id(`orrery-ev-${ev.id}-op`)
    .relative()
    .opacity(opTarget)
    .transition("opacity", { duration: opDur, easing: opEasing })
    .bg(CLEAR)
    .child(child);

  if (typeof onHover === "function") {
    opWrap = opWrap.on_hover((hovered, cx) => {
      if (hovered) onHover(ev.id, cx);
    });
  }

  return div()
    .id(`orrery-ev-${ev.id}-anchor`)
    .absolute()
    .left(wx * z + fgX - width / 2)
    .top(wy * z + fgY - height / 2)
    .bg(CLEAR)
    .child(opWrap);
}

// Dynamic Event: Stalking Void Eye (unified world-space scale, delayed gaze & shy hover-vanish)
function renderDynamicVoidEye(ev, pal, fgX, fgY, z, entropy, handlers = null, simNow = Date.now()) {
  const hasBlocked = Boolean(entropy?.hasBlocked);
  const isExit = ev.phase === "exit";
  const isSpawn = ev.phase === "spawn";
  const isScared = Boolean(ev.scared);
  const gaze = ev.gazeDir === "left" || ev.gazeDir === "right" ? ev.gazeDir : "center";
  const frameMs = isScared ? 150 : hasBlocked ? 360 : 490;
  const irisColor = hasBlocked ? pal.voidDreadHi : pal.voidEmberHi;
  const rimColor = hasBlocked ? pal.voidEmber : pal.voidRim;
  const pfx = `orrery-ev-${ev.id}`;
  const eyeFont = Math.max(3.5, 12 * z);
  const eyeLHNum = Math.max(4.5, 15 * z);
  const eyeLH = `${eyeLHNum.toFixed(2)}px`;
  const onHover = handlers?.onAnomalyHover || null;

  // When caught by hovering directly over it: brief 180ms wide flinch ("it knows you saw it"), then ash!
  if (isScared) {
    const flinching = typeof ev.flinchUntil === "number" && simNow < ev.flinchUntil;
    const ashRows = flinching
      ? [
          [{ text: "   .-------.   ", color: pal.voidDreadHi }],
          [
            { text: "  (   ", color: pal.voidDreadHi, bg: pal.canvas },
            { text: "◉", color: "#fff0d6", bg: pal.canvas, bold: true },
            { text: "   )  ", color: pal.voidDreadHi, bg: pal.canvas },
          ],
          [{ text: "   '-------'   ", color: pal.voidDreadHi }],
        ]
      : [
          [{ text: "   ·   .   '   ", color: pal.voidDeep }],
          [
            {
              id: `${pfx}-scared`,
              frames: ["  ───────────  ", "   · - · - ·   ", "    ·  .  '    "],
              framesMs: 140,
              color: pal.voidRim,
            },
          ],
          [{ text: "     '   ·     ", color: pal.voidDeep }],
        ];
    const ashArt = renderSculpture(`${pfx}-scared-art`, ashRows, {
      fontSize: eyeFont,
      lineHeight: eyeLH,
      color: pal.voidRim,
    });
    const sz = measureSculpture(ashRows, eyeFont, eyeLHNum);
    return wrapDynamicMotion(ev, ashArt, { fgX, fgY, z, width: sz.width, height: sz.height });
  }

  // Variant 1: Lean, eerie horizontal Slit Watcher (`<--- ( ◎ ) --->`)
  if (ev.variant === 1) {
    const slitStates = isExit
      ? ["slit", "closed", "closed"]
      : isSpawn
        ? ["closed", "slit"]
        : gaze === "left"
          ? ["open", "left", "left", "left", "stare", "left", "slit", "left"]
          : gaze === "right"
            ? ["open", "right", "right", "right", "stare", "right", "slit", "right"]
            : ["slit", "open", "left", "open", "right", "dilate", "stare", "open"];
    const mapS = (tbl) => slitStates.map((s) => tbl[s] ?? tbl.open);
    const rows = [
      [
        {
          id: `${pfx}-s0`,
          frames: mapS({
            closed: "               ",
            slit: "    .-----.    ",
            open: "   .-------.   ",
            left: "   .-------.   ",
            right: "   .-------.   ",
            dilate: "  .---------.  ",
            stare: "   .-------.   ",
          }),
          framesMs: frameMs,
          color: pal.voidDeep,
        },
      ],
      [
        {
          id: `${pfx}-s1-l`,
          frames: mapS({
            closed: " .---",
            slit: " <-- ",
            open: " <--(",
            left: " <--(",
            right: " <--(",
            dilate: " <-( ",
            stare: " <--(",
          }),
          framesMs: frameMs,
          color: rimColor,
          bg: pal.canvas,
        },
        {
          id: `${pfx}-s1-c`,
          frames: mapS({
            closed: "-----",
            slit: " --- ",
            open: "  *  ",
            left: " *   ",
            right: "   * ",
            dilate: "  ◎  ",
            stare: "  ●  ",
          }),
          framesMs: frameMs,
          color: irisColor,
          bg: pal.canvas,
          bold: true,
        },
        {
          id: `${pfx}-s1-r`,
          frames: mapS({
            closed: "---. ",
            slit: " --> ",
            open: ")--> ",
            left: ")--> ",
            right: ")--> ",
            dilate: " )-> ",
            stare: ")--> ",
          }),
          framesMs: frameMs,
          color: rimColor,
          bg: pal.canvas,
        },
      ],
      [
        {
          id: `${pfx}-s2`,
          frames: mapS({
            closed: "               ",
            slit: "    '-----'    ",
            open: "   '-------'   ",
            left: "   '-------'   ",
            right: "   '-------'   ",
            dilate: "  '---------'  ",
            stare: "   '-------'   ",
          }),
          framesMs: frameMs,
          color: pal.voidDeep,
        },
      ],
    ];
    const art = renderSculpture(`${pfx}-art`, rows, {
      fontSize: eyeFont,
      lineHeight: eyeLH,
      color: rimColor,
    });
    const sz = measureSculpture(rows, eyeFont, eyeLHNum);
    return wrapDynamicMotion(ev, art, { fgX, fgY, z, onHover, width: sz.width, height: sz.height });
  }

  // Variant 2: Tri-Pupil Seraphic Cluster (3 unsynchronized tiny eyes inside an obsidian veil)
  if (ev.variant === 2) {
    const pLeft = gaze === "left" ? "* " : gaze === "right" ? " *" : "●";
    const rows = [
      [{ text: "     .---.     ", color: pal.voidDeep }],
      [
        { text: "   .( ", color: rimColor, bg: pal.canvas },
        {
          id: `${pfx}-tri-top`,
          frames: [" * ", " ◎ ", " - ", " ● ", " * "],
          framesMs: Math.round(frameMs * 1.15),
          color: irisColor,
          bg: pal.canvas,
          bold: true,
        },
        { text: " ).   ", color: rimColor, bg: pal.canvas },
      ],
      [
        { text: " (", color: rimColor, bg: pal.canvas },
        {
          id: `${pfx}-tri-l`,
          frames: [pLeft.length === 1 ? ` ${pLeft} ` : ` ${pLeft}`, " - ", " ◎ ", " * ", " ● "],
          framesMs: Math.round(frameMs * 0.92),
          color: irisColor,
          bg: pal.canvas,
          bold: true,
        },
        { text: ") . (", color: pal.voidBone, bg: pal.canvas },
        {
          id: `${pfx}-tri-r`,
          frames: [" ◎ ", " * ", " ● ", " - ", " * "],
          framesMs: Math.round(frameMs * 1.31),
          color: irisColor,
          bg: pal.canvas,
          bold: true,
        },
        { text: ") ", color: rimColor, bg: pal.canvas },
      ],
      [{ text: "   '-.---.-'   ", color: pal.voidDeep }],
    ];
    const art = renderSculpture(`${pfx}-art`, rows, {
      fontSize: eyeFont,
      lineHeight: eyeLH,
      color: rimColor,
    });
    const sz = measureSculpture(rows, eyeFont, eyeLHNum);
    return wrapDynamicMotion(ev, art, { fgX, fgY, z, onHover, width: sz.width, height: sz.height });
  }

  // Variant 3: Vertical Abyssal Lid (narrow vertical slit eye peering through dark lashes)
  if (ev.variant === 3) {
    const vStates = isExit
      ? ["slit", "closed", "closed"]
      : isSpawn
        ? ["closed", "slit"]
        : ["slit", "open", "wide", "stare", "open", "slit", "stare", "open"];
    const mapV = (tbl) => vStates.map((s) => tbl[s] ?? tbl.open);
    const rows = [
      [{ text: "    ^    ", color: pal.voidDeep }],
      [
        {
          id: `${pfx}-v1`,
          frames: mapV({ closed: "    |    ", slit: "   /|\\   ", open: "  / | \\  ", wide: " /  |  \\ ", stare: "  / | \\  " }),
          framesMs: frameMs,
          color: rimColor,
          bg: pal.canvas,
        },
      ],
      [
        {
          id: `${pfx}-v2-l`,
          frames: mapV({ closed: "   |", slit: "  ( ", open: " (  ", wide: "(   ", stare: " (  " }),
          framesMs: frameMs,
          color: pal.voidBone,
          bg: pal.canvas,
        },
        {
          id: `${pfx}-v2-c`,
          frames: mapV({ closed: "|", slit: "|", open: "◈", wide: "◉", stare: "●" }),
          framesMs: frameMs,
          color: irisColor,
          bg: pal.canvas,
          bold: true,
        },
        {
          id: `${pfx}-v2-r`,
          frames: mapV({ closed: "|   ", slit: " )  ", open: "  ) ", wide: "   )", stare: "  ) " }),
          framesMs: frameMs,
          color: pal.voidBone,
          bg: pal.canvas,
        },
      ],
      [
        {
          id: `${pfx}-v3`,
          frames: mapV({ closed: "    |    ", slit: "   \\|/   ", open: "  \\ | /  ", wide: " \\  |  / ", stare: "  \\ | /  " }),
          framesMs: frameMs,
          color: rimColor,
          bg: pal.canvas,
        },
      ],
      [{ text: "    v    ", color: pal.voidDeep }],
    ];
    const art = renderSculpture(`${pfx}-art`, rows, {
      fontSize: eyeFont,
      lineHeight: eyeLH,
      color: rimColor,
    });
    const sz = measureSculpture(rows, eyeFont, eyeLHNum);
    return wrapDynamicMotion(ev, art, { fgX, fgY, z, onHover, width: sz.width, height: sz.height });
  }

  // Variant 0: Full 7-row Stalking Void Eye — opens, tracks cursor/blocked gaze, snaps shut on exit
  const STATES = isExit
    ? ["half", "slit", "closed", "closed"]
    : isSpawn
      ? ["closed", "slit"]
      : gaze === "left"
        ? ["half", "left", "left", "left", "stare", "left", "left", "slit", "left"]
        : gaze === "right"
          ? ["half", "right", "right", "right", "stare", "right", "right", "slit", "right"]
          : [
              "slit",
              "half",
              "center",
              "left",
              "center",
              "right",
              "wide",
              "stare",
              "stare",
              "half",
              "slit",
              "wide",
              "center",
            ];
  const mapFrames = (table) => STATES.map((st) => table[st] ?? table.center);
  const blank19 = "                   ";

  const rows = [
    [
      {
        id: `${pfx}-r0`,
        frames: mapFrames({
          center: "      .-----.      ",
          left: "      .-----.      ",
          right: "      .-----.      ",
          stare: "      .-----.      ",
          wide: "     .-------.     ",
          half: blank19,
          slit: blank19,
          closed: blank19,
        }),
        framesMs: frameMs,
        color: pal.voidDeep,
      },
    ],
    [
      {
        id: `${pfx}-r1`,
        frames: mapFrames({
          center: "   .-'       '-.   ",
          left: "   .-'       '-.   ",
          right: "   .-'       '-.   ",
          stare: "   .-'       '-.   ",
          wide: "  .-'         '-.  ",
          half: "     .-------.     ",
          slit: blank19,
          closed: blank19,
        }),
        framesMs: frameMs,
        color: rimColor,
      },
    ],
    [
      {
        id: `${pfx}-r2-l`,
        frames: mapFrames({
          center: " .'    ",
          left: " .'    ",
          right: " .'    ",
          stare: " .'    ",
          wide: ".'    .",
          half: " .-'   ",
          slit: "   .---",
          closed: "       ",
        }),
        framesMs: frameMs,
        color: rimColor,
      },
      {
        id: `${pfx}-r2-m`,
        frames: mapFrames({
          center: ".---.",
          left: ".---.",
          right: ".---.",
          stare: ".---.",
          wide: "-----",
          half: ".---.",
          slit: "-----",
          closed: "     ",
        }),
        framesMs: frameMs,
        color: pal.voidBone,
        bg: pal.canvas,
      },
      {
        id: `${pfx}-r2-r`,
        frames: mapFrames({
          center: "    '. ",
          left: "    '. ",
          right: "    '. ",
          stare: "    '. ",
          wide: ".    '.",
          half: "   '-. ",
          slit: "---.   ",
          closed: "       ",
        }),
        framesMs: frameMs,
        color: rimColor,
      },
    ],
    [
      {
        id: `${pfx}-r3-l`,
        frames: mapFrames({
          center: "<    ",
          left: "<    ",
          right: "<    ",
          stare: "<    ",
          wide: "<    ",
          half: "<    ",
          slit: "<  --",
          closed: " .---",
        }),
        framesMs: frameMs,
        color: rimColor,
      },
      {
        id: `${pfx}-r3-il`,
        frames: mapFrames({
          center: " (",
          left: " (",
          right: " (",
          stare: " (",
          wide: "( ",
          half: " (",
          slit: " -",
          closed: "--",
        }),
        framesMs: frameMs,
        color: pal.voidBone,
        bg: pal.canvas,
      },
      {
        id: `${pfx}-r3-pl`,
        frames: mapFrames({
          center: " ",
          left: "*",
          right: " ",
          stare: " ",
          wide: " ",
          half: " ",
          slit: "-",
          closed: "-",
        }),
        framesMs: frameMs,
        color: irisColor,
        bg: pal.canvas,
        bold: true,
      },
      {
        id: `${pfx}-r3-pc`,
        frames: mapFrames({
          center: " * ",
          left: "   ",
          right: "   ",
          stare: " ● ",
          wide: " ◎ ",
          half: " * ",
          slit: " - ",
          closed: "---",
        }),
        framesMs: frameMs,
        color: irisColor,
        bg: pal.canvas,
        bold: true,
      },
      {
        id: `${pfx}-r3-pr`,
        frames: mapFrames({
          center: " ",
          left: " ",
          right: "*",
          stare: " ",
          wide: " ",
          half: " ",
          slit: "-",
          closed: "-",
        }),
        framesMs: frameMs,
        color: irisColor,
        bg: pal.canvas,
        bold: true,
      },
      {
        id: `${pfx}-r3-ir`,
        frames: mapFrames({
          center: ") ",
          left: ") ",
          right: ") ",
          stare: ") ",
          wide: " )",
          half: ") ",
          slit: "- ",
          closed: "--",
        }),
        framesMs: frameMs,
        color: pal.voidBone,
        bg: pal.canvas,
      },
      {
        id: `${pfx}-r3-r`,
        frames: mapFrames({
          center: "    >",
          left: "    >",
          right: "    >",
          stare: "    >",
          wide: "    >",
          half: "    >",
          slit: "--  >",
          closed: "---. ",
        }),
        framesMs: frameMs,
        color: rimColor,
      },
    ],
    [
      {
        id: `${pfx}-r4-l`,
        frames: mapFrames({
          center: " '.    ",
          left: " '.    ",
          right: " '.    ",
          stare: " '.    ",
          wide: "'.    '",
          half: " '-.   ",
          slit: "   '---",
          closed: "       ",
        }),
        framesMs: frameMs,
        color: rimColor,
      },
      {
        id: `${pfx}-r4-m`,
        frames: mapFrames({
          center: "'---'",
          left: "'---'",
          right: "'---'",
          stare: "'---'",
          wide: "-----",
          half: "'---'",
          slit: "-----",
          closed: "     ",
        }),
        framesMs: frameMs,
        color: pal.voidBone,
        bg: pal.canvas,
      },
      {
        id: `${pfx}-r4-r`,
        frames: mapFrames({
          center: "    .' ",
          left: "    .' ",
          right: "    .' ",
          stare: "    .' ",
          wide: "'    .'",
          half: "   .-' ",
          slit: "---'   ",
          closed: "       ",
        }),
        framesMs: frameMs,
        color: rimColor,
      },
    ],
    [
      {
        id: `${pfx}-r5`,
        frames: mapFrames({
          center: "   '-.       .-'   ",
          left: "   '-.       .-'   ",
          right: "   '-.       .-'   ",
          stare: "   '-.       .-'   ",
          wide: "  '-.         .-'  ",
          half: "     '-------'     ",
          slit: blank19,
          closed: blank19,
        }),
        framesMs: frameMs,
        color: rimColor,
      },
    ],
    [
      {
        id: `${pfx}-r6`,
        frames: mapFrames({
          center: "      '-----'      ",
          left: "      '-----'      ",
          right: "      '-----'      ",
          stare: "      '-----'      ",
          wide: "     '-------'     ",
          half: blank19,
          slit: blank19,
          closed: blank19,
        }),
        framesMs: frameMs,
        color: pal.voidDeep,
      },
    ],
  ];

  const sculpture = renderSculpture(`${pfx}-art`, rows, {
    fontSize: eyeFont,
    lineHeight: eyeLH,
    color: rimColor,
  });

  const sz = measureSculpture(rows, eyeFont, eyeLHNum);
  return wrapDynamicMotion(ev, sculpture, { fgX, fgY, z, onHover, width: sz.width, height: sz.height });
}

// Dynamic Event: Spacetime Tear (rips open at random spot, glitches violently, seals shut on hover or exit)
function renderDynamicTear(ev, pal, fgX, fgY, z, entropy, handlers = null) {
  const hasBlocked = Boolean(entropy?.hasBlocked);
  const isWorking = Boolean(entropy?.isWorking);
  const bg = pal.canvas;
  const pfx = `orrery-ev-${ev.id}`;
  const isQuietPhase = ev.phase === "spawn" || ev.phase === "exit";
  const ms = hasBlocked ? 145 : 195;

  const coreColor = hasBlocked
    ? pal.voidDreadHi
    : isWorking
      ? pal.voidTealHi
      : pal.voidEmberHi;
  const edgeColor = hasBlocked ? pal.voidDread : pal.voidRim;
  const accentColor = hasBlocked ? pal.voidDreadHi : pal.voidTealHi;

  let rows;
  if (isQuietPhase) {
    // Collapsing / budding hairline crack before ripping wide or sealing shut
    rows =
      ev.variant === 1
        ? [
            [{ text: "    /  ", color: pal.voidDeep }],
            [{ text: "   :   ", color: edgeColor, bg }],
            [{ text: "  /    ", color: pal.voidDeep }],
          ]
        : [
            [{ text: "   .   ", color: pal.voidDeep }],
            [{ text: "   :   ", color: edgeColor, bg }],
            [{ text: "   '   ", color: pal.voidDeep }],
          ];
  } else if (ev.variant === 3) {
    // Variant 3: Circular Hairline Reality Pinprick / Void Crater (9-char rows)
    rows = [
      [
        {
          id: `${pfx}-c0`,
          frames: ["  .─░─.  ", "  .─▒─.  ", "  .─×─.  ", "  .─░─.  "],
          framesMs: ms,
          color: edgeColor,
        },
      ],
      [
        {
          id: `${pfx}-c1-l`,
          frames: [" /░", " (▒", " /×", " (░"],
          framesMs: ms,
          color: pal.voidRim,
          bg,
        },
        {
          id: `${pfx}-c1-c`,
          frames: ["×!×", "░#░", "▒%▒", "!×!"],
          framesMs: ms,
          color: coreColor,
          bg,
          bold: true,
        },
        {
          id: `${pfx}-c1-r`,
          frames: ["░\\ ", "▒) ", "×\\ ", "░) "],
          framesMs: ms,
          color: pal.voidRim,
          bg,
        },
      ],
      [
        {
          id: `${pfx}-c2-l`,
          frames: ["(▒ ", "/░ ", "(× ", "/▒ "],
          framesMs: ms,
          color: edgeColor,
          bg,
        },
        {
          id: `${pfx}-c2-c`,
          frames: [" ◉ ", " × ", " ◎ ", " # "],
          framesMs: ms,
          color: accentColor,
          bg,
          bold: true,
        },
        {
          id: `${pfx}-c2-r`,
          frames: [" ▒)", " ░\\", " ×)", " ▒\\"],
          framesMs: ms,
          color: edgeColor,
          bg,
        },
      ],
      [
        {
          id: `${pfx}-c3`,
          frames: ["  '─░─'  ", "  '─▒─'  ", "  '─×─'  ", "  '─░─'  "],
          framesMs: ms,
          color: pal.voidDeep,
        },
      ],
    ];
  } else if (ev.variant === 2) {
    // Variant 2: Fractured void-diamond rupture (uniform 7-char rows)
    rows = [
      [
        {
          id: `${pfx}-d0`,
          frames: ["  /^\\  ", " ░/^\\░ ", "  ///  ", " \\###/ ", "  /^\\  "],
          framesMs: ms,
          color: edgeColor,
        },
      ],
      [
        {
          id: `${pfx}-d1-l`,
          frames: [" ░▒", " / ", " ×!", " \\\\ ", " ▒/"].map((s) => s.slice(0, 3)),
          framesMs: ms,
          color: pal.voidRim,
        },
        {
          id: `${pfx}-d1-c`,
          frames: ["×", "!", "%", "#", "×"],
          framesMs: ms,
          color: coreColor,
          bg,
          bold: true,
        },
        {
          id: `${pfx}-d1-r`,
          frames: ["▒░ ", " \\ ", "!× ", "// ", "\\▒ "],
          framesMs: ms,
          color: pal.voidRim,
        },
      ],
      [
        {
          id: `${pfx}-d2-l`,
          frames: ["×!", "░▒", "#%", " :", "×!"],
          framesMs: ms,
          color: edgeColor,
        },
        {
          id: `${pfx}-d2-c`,
          frames: ["×!×", "#%#", "///", "\\\\\\", "×!×"],
          framesMs: ms,
          color: accentColor,
          bg,
          bold: true,
        },
        {
          id: `${pfx}-d2-r`,
          frames: ["!×", "▒░", "%#", ": ", "!×"],
          framesMs: ms,
          color: edgeColor,
        },
      ],
      [
        {
          id: `${pfx}-d3-l`,
          frames: [" ▒░", " \\ ", " \\\\", " //", " ░\\"],
          framesMs: ms,
          color: pal.voidRim,
        },
        {
          id: `${pfx}-d3-c`,
          frames: ["%", "!", "#", "×", "!"],
          framesMs: ms,
          color: coreColor,
          bg,
          bold: true,
        },
        {
          id: `${pfx}-d3-r`,
          frames: ["░▒ ", " / ", "// ", "\\\\ ", "/░ "],
          framesMs: ms,
          color: pal.voidRim,
        },
      ],
      [
        {
          id: `${pfx}-d4`,
          frames: ["  \\v/  ", "  #%#  ", "  \\\\\\  ", "  ///  ", "  ·:·  "],
          framesMs: ms,
          color: pal.voidDeep,
        },
      ],
    ];
  } else if (ev.variant === 1) {
    // Variant 1: Diagonal jagged reality slash
    rows = [
      [
        {
          id: `${pfx}-sl0`,
          frames: ["   /// ", "  ░▒/  ", "  \\#\\  ", "   /·  ", "  //░  "],
          framesMs: ms,
          color: edgeColor,
        },
      ],
      [
        {
          id: `${pfx}-sl1-l`,
          frames: ["  ░▒", "  \\\\", "  /·", "  ▒/", "  ×!"],
          framesMs: ms,
          color: pal.voidRim,
        },
        {
          id: `${pfx}-sl1-c`,
          frames: ["×", "!", "#", "%", "×"],
          framesMs: ms,
          color: coreColor,
          bg,
          bold: true,
        },
        {
          id: `${pfx}-sl1-r`,
          frames: ["▒░", "//", "· ", "░ ", "!×"],
          framesMs: ms,
          color: pal.voidDeep,
        },
      ],
      [
        {
          id: `${pfx}-sl2-l`,
          frames: [" ×!", " #%", " ░▒", " / ", " !×"],
          framesMs: ms,
          color: edgeColor,
        },
        {
          id: `${pfx}-sl2-c`,
          frames: ["!", "×", "#", "!", "%"],
          framesMs: ms,
          color: accentColor,
          bg,
          bold: true,
        },
        {
          id: `${pfx}-sl2-r`,
          frames: ["!× ", "\\\\ ", "▒░ ", "\\  ", "×! "],
          framesMs: ms,
          color: edgeColor,
        },
      ],
      [
        {
          id: `${pfx}-sl3`,
          frames: [" #%#   ", " ///   ", " \\▒    ", " :\\    ", " ░//   "],
          framesMs: ms,
          color: pal.voidDeep,
        },
      ],
    ];
  } else {
    // Variant 0: Jagged vertical void fissure
    rows = [
      [
        {
          id: `${pfx}-vf0`,
          frames: ["  \\|\\  ", "  ░|░  ", "  /|\\  ", "  #|#  ", "   |   "],
          framesMs: ms,
          color: edgeColor,
        },
      ],
      [
        {
          id: `${pfx}-vf1-l`,
          frames: [" ░▒", " \\|", " ×!", " / ", " ▒|"],
          framesMs: ms,
          color: pal.voidRim,
        },
        {
          id: `${pfx}-vf1-c`,
          frames: ["×", "!", "%", "#", "|"],
          framesMs: ms,
          color: coreColor,
          bg,
          bold: true,
        },
        {
          id: `${pfx}-vf1-r`,
          frames: ["▒░ ", "|/ ", "!× ", " \\ ", "|░ "],
          framesMs: ms,
          color: pal.voidRim,
        },
      ],
      [
        {
          id: `${pfx}-vf2-l`,
          frames: [" ×!", " ░▒", " #%", " \\:", " ▒!"],
          framesMs: ms,
          color: edgeColor,
        },
        {
          id: `${pfx}-vf2-c`,
          frames: ["#", "×", "!", "%", "×"],
          framesMs: ms,
          color: accentColor,
          bg,
          bold: true,
        },
        {
          id: `${pfx}-vf2-r`,
          frames: ["!× ", "▒░ ", "%# ", ":/ ", "!░ "],
          framesMs: ms,
          color: edgeColor,
        },
      ],
      [
        {
          id: `${pfx}-vf3`,
          frames: ["  /|\\  ", "  \\#/  ", "  ░|▒  ", "   |\\  ", "   :   "],
          framesMs: ms,
          color: pal.voidDeep,
        },
      ],
    ];
  }

  const tearFont = Math.max(3.5, SMALL_FONT * z);
  const tearLHNum = Math.max(4.5, 13 * z);
  const art = renderSculpture(`${pfx}-art`, rows, {
    fontSize: tearFont,
    lineHeight: `${tearLHNum.toFixed(2)}px`,
    color: pal.voidDeep,
  });

  const sz = measureSculpture(rows, tearFont, tearLHNum);
  return wrapDynamicMotion(ev, art, {
    fgX,
    fgY,
    z,
    onHover: handlers?.onAnomalyHover || null,
    width: sz.width,
    height: sz.height,
  });
}

// Dynamic Event: Creeping Abyssal Tendril (reaches in from a random edge, writhes, recoils if hovered!)
function renderDynamicTendril(ev, pal, fgX, fgY, z, entropy, handlers = null, simNow = Date.now()) {
  const hasBlocked = Boolean(entropy?.hasBlocked);
  const speedScale = hasBlocked ? 0.80 : 1.0;
  const edge = ev.variant || "left";
  const thorny = ev.style === 1;
  const pfx = `orrery-ev-${ev.id}`;

  const horizontal = edge === "left" || edge === "right";
  const segSpecs = thorny
    ? edge === "left"
      ? [
          { ox: 0, oy: 0, dir: 1, period: 2400, ms: 440, color: pal.voidTendril, rows: [["═╬═> ", "═╪═> ", "═╫═> ", "═╪═> "], ["  \\~ ", "  /~ ", "  (~ ", "  \\~ "]] },
          { ox: 26, oy: 10, dir: -1, period: 2900, ms: 500, color: pal.voidRim, rows: [[" <~═>", " /~═>", " \\~═>", " <~═>"], ["  ~< ", "  ~/ ", "  ~\\ ", "  ~< "]] },
          { ox: 54, oy: 20, dir: 1, period: 3400, ms: 560, color: pal.voidTendrilHi, rows: [["  ─> ", "  ~> ", "  => ", "  ~> "], ["   ·>", "   '>", "   .>", "   ·>"]] },
          { ox: 80, oy: 28, dir: -1, period: 3900, ms: 620, color: pal.voidDeep, rows: [["   ·>", "   '>", "   :>", "   .>"], ["    .", "    '", "    ·", "    ."]] },
        ]
      : edge === "right"
        ? [
            { ox: 0, oy: 26, dir: -1, period: 3900, ms: 620, color: pal.voidDeep, rows: [[".    ", "'    ", "·    ", ".    "], ["<·   ", "<'   ", "<:   ", "<.   "]] },
            { ox: 24, oy: 18, dir: 1, period: 3400, ms: 560, color: pal.voidTendrilHi, rows: [[" <─  ", " <~  ", " <=  ", " <~  "], [" <·  ", " <'  ", " <.  ", " <·  "]] },
            { ox: 50, oy: 10, dir: -1, period: 2900, ms: 500, color: pal.voidRim, rows: [["<═~> ", "<═~\\ ", "<═~/ ", "<═~> "], ["  >~ ", "  \\~ ", "  /~ ", "  >~ "]] },
            { ox: 78, oy: 0, dir: 1, period: 2400, ms: 440, color: pal.voidTendril, rows: [[" <═╬═", " <═╪═", " <═╫═", " <═╪═"], ["  ~/ ", "  ~\\ ", "  ~) ", "  ~/ "]] },
          ]
        : edge === "bottom"
          ? [
              { ox: 12, oy: 0, dir: 1, period: 3700, ms: 600, color: pal.voidDeep, rows: [["  ^  ", "  ·  ", "  ^  ", "  .  "], ["  |  ", "  :  ", "  |  ", "  !  "]] },
              { ox: 6, oy: 26, dir: -1, period: 3000, ms: 500, color: pal.voidRim, rows: [[" /|\\ ", " \\|/ ", " /|\\ ", " :|: "], ["  ╫  ", "  ╪  ", "  ╫  ", "  |  "]] },
              { ox: 0, oy: 52, dir: 1, period: 2500, ms: 440, color: pal.voidTendrilHi, rows: [[" <║> ", " /║\\ ", " \\║/ ", " <║> "], ["  ╬  ", "  ╫  ", "  ╬  ", "  ╪  "]] },
            ]
          : [
              { ox: 0, oy: 0, dir: 1, period: 2500, ms: 440, color: pal.voidTendrilHi, rows: [["  ╬  ", "  ╫  ", "  ╬  ", "  ╪  "], [" <║> ", " \\║/ ", " /║\\ ", " <║> "]] },
              { ox: 6, oy: 26, dir: -1, period: 3000, ms: 500, color: pal.voidRim, rows: [["  ╫  ", "  ╪  ", "  ╫  ", "  |  "], [" \\|/ ", " /|\\ ", " \\|/ ", " :|: "]] },
              { ox: 12, oy: 52, dir: 1, period: 3700, ms: 600, color: pal.voidDeep, rows: [["  |  ", "  :  ", "  |  ", "  !  "], ["  v  ", "  ·  ", "  v  ", "  .  "]] },
            ]
    : edge === "left"
      ? [
          { ox: 0, oy: 0, dir: 1, period: 2600, ms: 460, color: pal.voidTendril, rows: [["~~(  ", " ~(  ", "~~\\  ", " ~(  "], ["  )~ ", "  )\\ ", "  (~ ", "  )/ "]] },
          { ox: 26, oy: 10, dir: -1, period: 3100, ms: 520, color: pal.voidTendrilHi, rows: [[" (~~ ", " /~~ ", " (~  ", " \\~  "], ["  \\~ ", "  )~ ", "  /~ ", "  (~ "]] },
          { ox: 54, oy: 20, dir: 1, period: 3500, ms: 580, color: pal.voidTendril, rows: [["  (~ ", "  \\~ ", "  )~ ", "  /~ "], ["   \\.", "   ).", "   (.", "   /."]] },
          { ox: 80, oy: 28, dir: -1, period: 4100, ms: 640, color: pal.voidDeep, rows: [["   ~:", "   ~'", "   :~", "   .~"], ["    .", "    '", "    ·", "    ."]] },
        ]
      : edge === "right"
        ? [
            { ox: 0, oy: 26, dir: -1, period: 4100, ms: 640, color: pal.voidDeep, rows: [[".    ", "'    ", "·    ", ".    "], [":~   ", "'~   ", "~:   ", "~.   "]] },
            { ox: 24, oy: 18, dir: 1, period: 3500, ms: 580, color: pal.voidTendril, rows: [[" )~  ", " /~  ", " (~  ", " \\~  "], [" (~  ", " \\~  ", " )~  ", " /~  "]] },
            { ox: 50, oy: 10, dir: -1, period: 3100, ms: 520, color: pal.voidTendrilHi, rows: [["  \\~~", "  )~~", "  (~~", "  /~~"], ["   )~", "   \\~", "   (~", "   /~"]] },
            { ox: 78, oy: 0, dir: 1, period: 2600, ms: 460, color: pal.voidTendril, rows: [["  (~~", "  /~~", "  \\~~", "  (~~"], ["   ) ", "   \\ ", "   ( ", "   / "]] },
          ]
        : edge === "bottom"
          ? [
              { ox: 12, oy: 0, dir: 1, period: 3900, ms: 620, color: pal.voidDeep, rows: [["  ·  ", "  .  ", "  '  ", "  .  "], ["  :~ ", "  /~ ", "  \\~ ", "  :~ "]] },
              { ox: 6, oy: 26, dir: -1, period: 3200, ms: 520, color: pal.voidTendril, rows: [[" (~  ", " /~  ", " )~  ", " \\~  "], ["  )~ ", "  \\~ ", "  (~ ", "  /~ "]] },
              { ox: 0, oy: 52, dir: 1, period: 2700, ms: 460, color: pal.voidTendrilHi, rows: [[" (~~ ", " \\~~ ", " )~~ ", " /~~ "], ["  \\~ ", "  )~ ", "  /~ ", "  (~ "]] },
            ]
          : [
              // top edge reaching downward
              { ox: 0, oy: 0, dir: 1, period: 2700, ms: 460, color: pal.voidTendrilHi, rows: [[" (~~ ", " \\~~ ", " )~~ ", " /~~ "], ["  \\~ ", "  )~ ", "  /~ ", "  (~ "]] },
              { ox: 6, oy: 26, dir: -1, period: 3200, ms: 520, color: pal.voidTendril, rows: [[" (~  ", " /~  ", " )~  ", " \\~  "], ["  )~ ", "  \\~ ", "  (~ ", "  /~ "]] },
              { ox: 12, oy: 52, dir: 1, period: 3900, ms: 620, color: pal.voidDeep, rows: [["  :~ ", "  /~ ", "  \\~ ", "  :~ "], ["  ·  ", "  .  ", "  '  ", "  .  "]] },
            ];

  const segNodes = [];
  const tFont = Math.max(3.5, SMALL_FONT * z);
  const tLHNum = Math.max(4.5, 13 * z);
  const tLH = `${tLHNum.toFixed(2)}px`;
  const now = simNow;

  // Compute exact bounding box across positive & negative segment offsets so the tendril stays
  // anchored cleanly at every screen edge while its hover hitbox wraps all segments accurately.
  const segW = 5 * tFont * 0.6 + 6;
  const segH = 2 * tLHNum + 4;
  let minX = 0;
  let minY = 0;
  let maxX = segW;
  let maxY = segH;
  for (const seg of segSpecs) {
    const sx = z >= 0.99 ? seg.ox : seg.ox * z;
    const sy = z >= 0.99 ? seg.oy : seg.oy * z;
    if (sx < minX) minX = sx;
    if (sy < minY) minY = sy;
    if (sx + segW > maxX) maxX = sx + segW;
    if (sy + segH > maxY) maxY = sy + segH;
  }
  const clusterW = Math.max(36, Math.round(maxX - minX));
  const clusterH = Math.max(24, Math.round(maxY - minY));
  const offX = -minX;
  const offY = -minY;

  for (let sIdx = 0; sIdx < segSpecs.length; sIdx++) {
    const seg = segSpecs[sIdx];
    const artRows = seg.rows.map((frameList, rIdx) => [
      {
        id: `${pfx}-s${sIdx}-r${rIdx}`,
        frames: frameList,
        framesMs: Math.round(seg.ms * speedScale),
        color: seg.color,
      },
    ]);
    const art = renderSculpture(`${pfx}-s${sIdx}-art`, artRows, {
      fontSize: tFont,
      lineHeight: tLH,
      color: seg.color,
    });
    const baseLeft = (z >= 0.99 ? seg.ox : seg.ox * z) + offX;
    const baseTop = (z >= 0.99 ? seg.oy : seg.oy * z) + offY;
    if (z >= 0.99) {
      const swayProp = horizontal ? "top" : "left";
      segNodes.push(
        div()
          .id(`${pfx}-s${sIdx}`)
          .absolute()
          .left(baseLeft)
          .top(baseTop)
          .bg(CLEAR)
          .child(
            div()
              .id(`${pfx}-s${sIdx}-sway`)
              .relative()
              .bg(CLEAR)
              .loop(swayProp, {
                from: -5 * seg.dir,
                to: 5 * seg.dir,
                period: Math.round(seg.period * speedScale),
                easing: "ease-in-out",
              })
              .child(art)
          )
      );
      continue;
    }
    const swayAmt = Math.sin((now / (seg.period * speedScale)) * Math.PI * 2) * 5 * seg.dir * z;
    segNodes.push(
      div()
        .id(`${pfx}-s${sIdx}`)
        .absolute()
        .left(baseLeft + (horizontal ? 0 : swayAmt))
        .top(baseTop + (horizontal ? swayAmt : 0))
        .bg(CLEAR)
        .child(art)
    );
  }

  const cluster = div()
    .id(`${pfx}-cluster`)
    .relative()
    .w(clusterW)
    .h(clusterH)
    .bg(CLEAR)
    .children(segNodes);
  // Offset anchor by `(minX, minY)` (passing `width: -2*minX, height: -2*minY` cancels `(-width/2, -height/2)`)
  return wrapDynamicMotion(ev, cluster, {
    fgX,
    fgY,
    z,
    width: -2 * minX,
    height: -2 * minY,
    onHover: handlers?.onAnomalyHover || null,
  });
}

// Dynamic Event: Passing Deep-Space Wraith (4 eerie silhouettes gliding one-way across the void)
function renderDynamicWraith(ev, pal, fgX, fgY, z, entropy) {
  const hasBlocked = Boolean(entropy?.hasBlocked);
  const pfx = `orrery-ev-${ev.id}`;
  const mainColor = hasBlocked ? pal.voidEmber : pal.voidRim;
  const coreColor = hasBlocked ? pal.voidDreadHi : pal.voidTealHi;

  let rows;
  if (ev.variant === 0) {
    // Variant 0: Veiled Diamond-Core Phantom
    rows = [
      [{ text: "    . - .    ", color: pal.voidDeep }],
      [
        { text: "  (  ", color: mainColor },
        {
          id: `${pfx}-core`,
          frames: [" ◇ ", " ◈ ", " ◇ ", " · "],
          framesMs: 740,
          color: coreColor,
        },
        { text: "  )  ", color: mainColor },
      ],
      [{ text: "    ' - '    ", color: pal.voidDeep }],
    ];
  } else if (ev.variant === 1) {
    // Variant 1: Undulating Shadow Manta / Ribbon
    rows = [
      [
        {
          id: `${pfx}-rib0`,
          frames: ["  . ~ · ~ .  ", "  · - ~ - ·  ", "  . ~ - ~ .  "],
          framesMs: 620,
          color: mainColor,
        },
      ],
      [
        {
          id: `${pfx}-rib1`,
          frames: ["~ ·   *   · ~", "· ~   ·   ~ ·", "~ -   +   - ~"],
          framesMs: 530,
          color: pal.voidDeep,
        },
      ],
    ];
  } else if (ev.variant === 2) {
    // Variant 2: Hollow Astral Bell / Deep-Void Jellyfish (uniform 13-char width)
    rows = [
      [{ text: "    .───.    ", color: mainColor }],
      [
        { text: " .' ", color: mainColor },
        {
          id: `${pfx}-bell-core`,
          frames: ["· ◈ ·", "· ◇ ·", "· + ·", "· ◇ ·"],
          framesMs: 860,
          color: coreColor,
        },
        { text: " '. ", color: mainColor },
      ],
      [{ text: "  '─┬─┬─┬─'  ", color: pal.voidDeep }],
      [
        {
          id: `${pfx}-bell-t0`,
          frames: ["    ~ : ~    ", "    : ~ :    ", "    ~ . ~    "],
          framesMs: 680,
          color: pal.voidRim,
        },
      ],
      [
        {
          id: `${pfx}-bell-t1`,
          frames: ["    ' · .    ", "    . ' ·    ", "    · . '    "],
          framesMs: 790,
          color: pal.voidDeep,
        },
      ],
    ];
  } else {
    // Variant 3: Distant Choir Halo (uniform 13-char width)
    rows = [
      [
        { text: "    ", color: pal.voidDeep },
        {
          id: `${pfx}-ch0`,
          frames: [".─✦─.", ".───.", ".─+─.", ".───."],
          framesMs: 720,
          color: mainColor,
        },
        { text: "    ", color: pal.voidDeep },
      ],
      [
        {
          id: `${pfx}-ch1`,
          frames: ["  (  · ·  )  ", "  ( ✦   · )  ", "  (  · ·  )  ", "  ( ·   ✦ )  "],
          framesMs: 720,
          color: coreColor,
        },
      ],
      [
        { text: "    ", color: pal.voidDeep },
        {
          id: `${pfx}-ch2`,
          frames: ["'───'", "'─+─'", "'───'", "'─✦─'"],
          framesMs: 720,
          color: mainColor,
        },
        { text: "    ", color: pal.voidDeep },
      ],
    ];
  }

  const wFont = Math.max(3.5, SMALL_FONT * z);
  const wLHNum = Math.max(4.5, 13 * z);
  const art = renderSculpture(`${pfx}-art`, rows, {
    fontSize: wFont,
    lineHeight: `${wLHNum.toFixed(2)}px`,
    color: mainColor,
  });

  const sz = measureSculpture(rows, wFont, wLHNum);
  return wrapDynamicMotion(ev, art, { fgX, fgY, z, width: sz.width, height: sz.height });
}

// Dynamic Event: Spontaneous Corrupted Star Collapse (4 varied compact forms)
function renderDynamicStarburst(ev, pal, fgX, fgY, z, entropy) {
  const hasBlocked = Boolean(entropy?.hasBlocked);
  const pfx = `orrery-ev-${ev.id}`;
  const fSize = Math.max(3.5, SMALL_FONT * z);
  const lhNum = Math.max(4.5, 13 * z);
  const lh = `${lhNum.toFixed(2)}px`;
  const ms = hasBlocked ? 220 : 300;
  const color =
    ev.variant === 0
      ? hasBlocked
        ? pal.voidDreadHi
        : pal.voidEmberHi
      : ev.variant === 1
        ? pal.voidTealHi
        : ev.variant === 2
          ? pal.voidRim
          : pal.beacon;

  if (ev.variant === 2) {
    // Variant 2: Tiny 3-row nova collapse ring
    const rows = [
      [{ id: `${pfx}-n0`, frames: ["  ·  ", " .-. ", "·   ·", "     "], framesMs: ms, color }],
      [{ id: `${pfx}-n1`, frames: [" ·*· ", "( × )", "· · ·", "  ·  "], framesMs: ms, color, bold: true }],
      [{ id: `${pfx}-n2`, frames: ["  ·  ", " '-' ", "·   ·", "     "], framesMs: ms, color }],
    ];
    const art = renderSculpture(`${pfx}-art`, rows, { fontSize: fSize, lineHeight: lh, color });
    const sz = measureSculpture(rows, fSize, lhNum);
    return wrapDynamicMotion(ev, art, { fgX, fgY, z, width: sz.width, height: sz.height });
  }

  const frames =
    ev.variant === 3
      ? ["·   ·", " + + ", " ✦ ✦ ", " + + ", "·   ·", "     "]
      : ev.variant === 1
        ? ["  ·  ", "  ◇  ", " -◈- ", "  ◇  ", "  ·  ", "     "]
        : [" · ", " + ", " × ", " ░ ", " × ", " · ", "   "];

  const glyph = div()
    .id(`${pfx}-glyph`)
    .font_family(MONO)
    .text_size(fSize)
    .line_height(lh)
    .text_color(color)
    .bg(CLEAR)
    .whitespace_nowrap()
    .frames(frames, ms);

  const gW = [...frames[0]].length * fSize * 0.6;
  return wrapDynamicMotion(ev, glyph, { fgX, fgY, z, width: gW, height: lhNum });
}

// Dynamic Event: Fragile Shooting Comet (quiet nocturnal beauty balancing the cosmic dread)

function renderDynamicEclipse(ev, pal, fgX, fgY, z, entropy) {
  const pfx = `orrery-ev-${ev.id}`;
  const hasBlocked = Boolean(entropy?.hasBlocked);
  const isDiamond = ev.variant === 2;
  const corona = hasBlocked ? pal.voidDread : isDiamond ? pal.starCool : ev.variant === 0 ? pal.voidEmber : pal.voidRim;
  const bg = pal.canvas;
  const fSize = Math.max(3.5, 11 * z);
  const lhNum = Math.max(4.5, 14 * z);
  const lh = `${lhNum.toFixed(2)}px`;
  const rows = isDiamond
    ? [
        [
          { text: "    . · ░ · ", color: pal.voidDeep },
          {
            id: `${pfx}-diam`,
            frames: ["✦", "*", "+", "✦"],
            framesMs: 760,
            color: "#fff0d6",
            bold: true,
          },
          { text: "    ", color: pal.voidDeep },
        ],
        [
          { text: "  · ░", color: corona },
          { text: " .---. ", color: pal.voidShadow, bg },
          { text: "░", color: pal.beacon },
          { text: " ·  ", color: corona },
        ],
        [
          { text: "  ░▒", color: corona },
          { text: " /     \\ ", color: pal.voidShadow, bg },
          { text: "▒░  ", color: corona },
        ],
        [
          { text: " ", color: corona },
          {
            id: `${pfx}-c-l`,
            frames: ["░▒", "▒░", "░·"],
            framesMs: 1100,
            color: corona,
          },
          { text: " |       | ", color: pal.voidShadow, bg },
          {
            id: `${pfx}-c-r`,
            frames: ["▒░", "░▒", "·░"],
            framesMs: 1100,
            color: corona,
          },
          { text: " ", color: corona },
        ],
        [
          { text: "  ░▒", color: corona },
          { text: " \\     / ", color: pal.voidShadow, bg },
          { text: "▒░  ", color: corona },
        ],
        [
          { text: "  · ░", color: corona },
          { text: " '---' ", color: pal.voidShadow, bg },
          { text: "░ ·  ", color: corona },
        ],
        [{ text: "    ' · ░ · '    ", color: pal.voidDeep }],
      ]
    : [
        [{ text: "    . · ░ · .    ", color: pal.voidDeep }],
        [
          { text: "  · ░", color: corona },
          { text: " .---. ", color: pal.voidShadow, bg },
          { text: "░ ·  ", color: corona },
        ],
        [
          { text: "  ░▒", color: corona },
          { text: " /     \\ ", color: pal.voidShadow, bg },
          { text: "▒░  ", color: corona },
        ],
        [
          { text: " ", color: corona },
          {
            id: `${pfx}-c-l`,
            frames: ["░▒", "▒░", "░·"],
            framesMs: 1100,
            color: corona,
          },
          { text: " |       | ", color: pal.voidShadow, bg },
          {
            id: `${pfx}-c-r`,
            frames: ["▒░", "░▒", "·░"],
            framesMs: 1100,
            color: corona,
          },
          { text: " ", color: corona },
        ],
        [
          { text: "  ░▒", color: corona },
          { text: " \\     / ", color: pal.voidShadow, bg },
          { text: "▒░  ", color: corona },
        ],
        [
          { text: "  · ░", color: corona },
          { text: " '---' ", color: pal.voidShadow, bg },
          { text: "░ ·  ", color: corona },
        ],
        [{ text: "    ' · ░ · '    ", color: pal.voidDeep }],
      ];
  const art = renderSculpture(`${pfx}-art`, rows, {
    fontSize: fSize,
    lineHeight: lh,
    color: corona,
  });
  const sz = measureSculpture(rows, fSize, lhNum);
  return wrapDynamicMotion(ev, art, { fgX, fgY, z, width: sz.width, height: sz.height });
}

// Dynamic Event: Gravity Ghost / Whispering Polyhedron Mirage (rotates, tugs nearby debris, dissolves on hover!)
function renderDynamicPhantom(ev, pal, fgX, fgY, z, entropy, handlers = null) {
  const pfx = `orrery-ev-${ev.id}`;
  const hasBlocked = Boolean(entropy?.hasBlocked);
  const edgeCol = hasBlocked ? pal.voidEmber : pal.voidTealHi;
  const frameCol = hasBlocked ? pal.voidRim : pal.voidObeliskHi;
  const bg = pal.canvas;
  const fSize = Math.max(3.5, 11.5 * z);
  const lhNum = Math.max(4.5, 14 * z);
  const lh = `${lhNum.toFixed(2)}px`;
  const ms = 540;

  const rows =
    ev.variant === 0
      ? [
          [{ id: `${pfx}-p0`, frames: ["     ^     ", "     ^     ", "     ^     ", "     ^     "], framesMs: ms, color: frameCol }],
          [{ id: `${pfx}-p1`, frames: ["   /   \\   ", "  /  |  \\  ", "  / |   \\  ", "  /   | \\  "], framesMs: ms, color: frameCol, bg }],
          [
            { id: `${pfx}-p2-l`, frames: ["  / ", "  / ", "  / ", "  / "], framesMs: ms, color: frameCol, bg },
            { id: `${pfx}-p2-c`, frames: ["─◇─", "─◈─", "─✦─", "─◈─"], framesMs: ms, color: edgeCol, bg, bold: true },
            { id: `${pfx}-p2-r`, frames: [" \\  ", " \\  ", " \\  ", " \\  "], framesMs: ms, color: frameCol, bg },
          ],
          [{ id: `${pfx}-p3`, frames: ["   \\   /   ", "  \\  |  /  ", "  \\   | /  ", "  \\ |   /  "], framesMs: ms, color: frameCol, bg }],
          [{ id: `${pfx}-p4`, frames: ["     v     ", "     v     ", "     v     ", "     v     "], framesMs: ms, color: pal.voidDeep }],
        ]
      : [
          [{ text: "   .──▲──.   ", color: pal.voidDeep }],
          [
            { text: "  / ", color: frameCol, bg },
            { id: `${pfx}-d1`, frames: [" / \\ ", " /|\\ ", " \\|/ ", " / \\ "], framesMs: ms, color: edgeCol, bg },
            { text: " \\  ", color: frameCol, bg },
          ],
          [
            { text: " <  ", color: frameCol, bg },
            { id: `${pfx}-d2`, frames: ["< ◈ >", "< ◇ >", "< · >", "< ◇ >"], framesMs: ms, color: edgeCol, bg, bold: true },
            { text: "  > ", color: frameCol, bg },
          ],
          [
            { text: "  \\ ", color: frameCol, bg },
            { id: `${pfx}-d3`, frames: [" \\ / ", " \\|/ ", " /|\\ ", " \\ / "], framesMs: ms, color: edgeCol, bg },
            { text: " /  ", color: frameCol, bg },
          ],
          [{ text: "   '──▼──'   ", color: pal.voidDeep }],
        ];

  const art = renderSculpture(`${pfx}-art`, rows, {
    fontSize: fSize,
    lineHeight: lh,
    color: frameCol,
  });
  const sz = measureSculpture(rows, fSize, lhNum);
  return wrapDynamicMotion(ev, art, {
    fgX,
    fgY,
    z,
    onHover: handlers?.onAnomalyHover || null,
    width: sz.width,
    height: sz.height,
  });
}

// Dynamic Event: Deep-Space Spore / Marine-Snow Drift (whisper-thin 3-row veil)
function renderDynamicSporeDrift(ev, pal, fgX, fgY, z) {
  const pfx = `orrery-ev-${ev.id}`;
  const fSize = Math.max(3.5, TINY_FONT * z);
  const lhNum = Math.max(4.5, 13 * z);
  const lh = `${lhNum.toFixed(2)}px`;
  const rows = [
    [
      {
        id: `${pfx}-sp0`,
        frames: ["·    '    .   ~   ·", " .   ·    '  ·   . ", "  ·   .   ~   '  · "],
        framesMs: 1150,
        color: pal.wisp,
      },
    ],
    [
      {
        id: `${pfx}-sp1`,
        frames: ["   ~   ·    .   '  ", "  .   ~   '   ·   .", " ·   .   ·   ~   ' "],
        framesMs: 1380,
        color: pal.voidRim,
      },
    ],
    [
      {
        id: `${pfx}-sp2`,
        frames: [" .   '    ·    .   ", "   ·   .    '   ·  ", "  '   ·   .   ·    "],
        framesMs: 1620,
        color: pal.starDust,
      },
    ],
  ];
  const art = renderSculpture(`${pfx}-art`, rows, {
    fontSize: fSize,
    lineHeight: lh,
    color: pal.wisp,
  });
  const sz = measureSculpture(rows, fSize, lhNum);
  return wrapDynamicMotion(ev, art, { fgX, fgY, z, width: sz.width, height: sz.height });
}

// Dynamic Event: Quiet Expanding ASCII Completion Ripple (triggered once when an agent finishes!)

export function renderDynamicAnomalies(events, pal, fgX = 0, fgY = 0, z = 1.0, entropy = {}, vpW = 1440, vpH = 900, handlers = null, simNow = Date.now()) {
  if (!Array.isArray(events) || events.length === 0) return [];
  const els = [];
  const pad = 320 * z + 140;
  for (const ev of events) {
    if (!ev || !ev.kind) continue;
    const wx = typeof ev.curX === "number" ? ev.curX : ev.x || 0;
    const wy = typeof ev.curY === "number" ? ev.curY : ev.y || 0;
    const sx = wx * z + fgX;
    const sy = wy * z + fgY;
    if (sx < -pad || sx > vpW + pad || sy < -pad || sy > vpH + pad) continue;
    if (ev.kind === "eye") {
      els.push(renderDynamicVoidEye(ev, pal, fgX, fgY, z, entropy, handlers, simNow));
    } else if (ev.kind === "tear") {
      els.push(renderDynamicTear(ev, pal, fgX, fgY, z, entropy, handlers));
    } else if (ev.kind === "tendril") {
      els.push(renderDynamicTendril(ev, pal, fgX, fgY, z, entropy, handlers, simNow));
    } else if (ev.kind === "phantom") {
      els.push(renderDynamicPhantom(ev, pal, fgX, fgY, z, entropy, handlers));
    } else if (ev.kind === "wraith") {
      els.push(renderDynamicWraith(ev, pal, fgX, fgY, z, entropy));
    } else if (ev.kind === "starburst") {
      els.push(renderDynamicStarburst(ev, pal, fgX, fgY, z, entropy));
    } else if (ev.kind === "eclipse") {
      els.push(renderDynamicEclipse(ev, pal, fgX, fgY, z, entropy));
    } else if (ev.kind === "spore") {
      els.push(renderDynamicSporeDrift(ev, pal, fgX, fgY, z));
    }
  }
  return els;
}

// --- Layer 1B: Persistent Physical Bodies (Asteroids, Derelicts, Slingshot Comets, Shards) ---
// Solid opaque ASCII bodies (`bg: pal.canvas`) that occlude stars, orbit/spiral into the
// Singularity, collide & shatter, corrupt near void anomalies, and shatter on click!
export function renderPhysicalBodies(bodies, pal, fgX = 0, fgY = 0, z = 1.0, vpW = 1440, vpH = 900, handlers = null, simNow = Date.now()) {
  if (!Array.isArray(bodies) || bodies.length === 0) return [];
  const bg = pal.canvas;
  const now = simNow;
  const els = [];
  const fBody = Math.max(3.5, 11 * z);
  const lhBodyNum = Math.max(4.5, 13.5 * z);
  const lhBody = `${lhBodyNum.toFixed(2)}px`;
  const fSmall = Math.max(3, SMALL_FONT * z);
  const lhSmallNum = Math.max(4, 12 * z);
  const lhSmall = `${lhSmallNum.toFixed(2)}px`;
  const smallHalfW = fSmall * 0.3;
  const smallHalfH = lhSmallNum * 0.5;
  const bodyHalfW = fBody * 0.3;
  const bodyHalfH = lhBodyNum * 0.5;
  const pad = 160 * z + 80;

  for (const b of bodies) {
    if (!b || !b.kind) continue;
    const sx = b.x * z + fgX;
    const sy = b.y * z + fgY;
    if (sx < -pad || sx > vpW + pad || sy < -pad || sy > vpH + pad) continue;

    // 1. Render real historical world-space dust trail (centered & angle-matched for comets!)
    if (Array.isArray(b.trail) && b.trail.length > 0) {
      const tLen = b.trail.length;
      const cometStroke = b.kind === "comet" ? boltGlyph(b.vx || 1, b.vy || 0) : "~";
      for (let ti = 0; ti < tLen; ti++) {
        const pt = b.trail[ti];
        const tsx = pt.x * z + fgX;
        const tsy = pt.y * z + fgY;
        if (tsx < -24 || tsx > vpW + 24 || tsy < -24 || tsy > vpH + 24) continue;
        const frac = (ti + 1) / (tLen + 1);
        const ch =
          b.kind === "comet"
            ? frac > 0.72
              ? cometStroke === "─"
                ? "="
                : cometStroke
              : frac > 0.42
                ? cometStroke === "─"
                  ? "-"
                  : cometStroke
                : "·"
            : frac > 0.5
              ? "~"
              : "·";
        const col =
          b.kind === "comet"
            ? b.variant === 2
              ? frac > 0.55
                ? pal.voidTealHi
                : pal.voidTeal
              : b.variant === 1
                ? frac > 0.55
                  ? pal.pulsar
                  : pal.starCool
                : frac > 0.65
                  ? pal.starWarm
                  : frac > 0.35
                    ? pal.starCool
                    : pal.starMid
            : b.isMeteor
              ? frac > 0.6
                ? pal.beacon
                : pal.voidEmberHi
              : b.corrupted
                ? pal.voidEmber
                : pal.voidRim;
        els.push(
          div()
            .id(`orrery-body-tr-${b.id}-${ti}`)
            .absolute()
            .left(tsx - smallHalfW)
            .top(tsy - smallHalfH)
            .opacity(Number((0.22 + frac * 0.62).toFixed(2)))
            .font_family(MONO)
            .text_size(fSmall)
            .line_height(lhSmall)
            .text_color(col)
            .bg(CLEAR)
            .child(ch)
        );
      }
    }

    const pfx = `orrery-body-${b.id}`;
    const isCorrupt = Boolean(b.corrupted);
    const fadeIn = Math.min(1, (now - (b.spawnedAt || 0)) / Math.max(1, b.fadeInMs || 600));
    const fadeOut = b.endsAt ? Math.min(1, Math.max(0, (b.endsAt - now) / 1400)) : 1;
    const maxOp = b.kind === "comet" ? 0.88 : b.kind === "shard" ? 0.72 : 0.82;
    const op = Number(Math.max(0.08, Math.min(maxOp, fadeIn * fadeOut * maxOp)).toFixed(2));

    if (b.kind === "comet") {
      const headCol = b.variant === 2 ? pal.voidTealHi : b.variant === 1 ? pal.pulsar : pal.beacon;
      const head = div()
        .id(`${pfx}-head`)
        .absolute()
        .left(sx - bodyHalfW)
        .top(sy - bodyHalfH)
        .opacity(op)
        .font_family(MONO)
        .text_size(fBody)
        .line_height(lhBody)
        .font_bold()
        .text_color(headCol)
        .bg(CLEAR)
        .frames(b.variant === 2 ? ["◈", "✦", "◇", "*"] : ["✦", "*", "✦", "+"], 240);
      els.push(head);
      continue;
    }

    if (b.kind === "shard") {
      const shardFrames =
        b.variant === 3
          ? ["◇", "◈", "✦", "·"]
          : b.variant === 0
            ? ["◇", "/", "·", "\\"]
            : b.variant === 1
              ? ["*", "×", "·", "+"]
              : ["/", "-", "\\", "|"];
      const shardCol = isCorrupt ? pal.voidEmberHi : b.variant === 3 ? pal.voidTealHi : pal.lunarHi;
      els.push(
        div()
          .id(`${pfx}-shard`)
          .absolute()
          .left(sx - smallHalfW)
          .top(sy - smallHalfH)
          .opacity(op)
          .font_family(MONO)
          .text_size(fSmall)
          .line_height(lhSmall)
          .text_color(shardCol)
          .bg(bg)
          .frames(shardFrames, b.spinPeriod || 680)
      );
      continue;
    }

    // Solid opaque physical bodies (5 Asteroids, 4 Derelicts, 3 Monoliths, 2 Void Lanterns — click to shatter!)
    let rows;
    let estCols = 9;
    if (b.kind === "monolith") {
      const hi = isCorrupt ? pal.voidEmber : pal.voidObeliskHi;
      const mid = isCorrupt ? pal.voidDeep : pal.voidObeliskMid;
      const runeCol = isCorrupt ? pal.voidDreadHi : pal.voidTealHi;
      if (b.variant === 0) {
        // Carved Obsidian Stele
        estCols = 7;
        rows = [
          [{ text: "  /^\\  ", color: hi, bg }],
          [
            { text: " | ", color: hi, bg },
            {
              id: `${pfx}-rune`,
              frames: ["◇", "◈", "·", "◇"],
              framesMs: 1120,
              color: runeCol,
              bg,
              bold: true,
            },
            { text: " | ", color: mid, bg },
          ],
          [{ text: " | : | ", color: mid, bg }],
          [{ text: " |___| ", color: pal.voidDeep, bg }],
        ];
      } else if (b.variant === 1) {
        // Split Floating Obelisk-Slab
        estCols = 7;
        rows = [
          [{ text: " .───. ", color: hi, bg }],
          [{ text: " |:::| ", color: mid, bg }],
          [
            { text: " · ", color: pal.voidDeep },
            {
              id: `${pfx}-gap`,
              frames: ["✦", "·", "◇", "·"],
              framesMs: 960,
              color: runeCol,
              bold: true,
            },
            { text: " · ", color: pal.voidDeep },
          ],
          [{ text: " |___| ", color: mid, bg }],
        ];
      } else {
        // Rune-Etched Prism (uniform 9-char odd width, center col 4)
        rows = [
          [{ text: "    ^    ", color: hi, bg }],
          [
            { text: "   /", color: hi, bg },
            {
              id: `${pfx}-prism`,
              frames: ["◈", "◇", "+", "◇"],
              framesMs: 1240,
              color: runeCol,
              bg,
              bold: true,
            },
            { text: "\\   ", color: mid, bg },
          ],
          [{ text: "  /_=_\\  ", color: mid, bg }],
          [{ text: "   \\_/   ", color: pal.voidDeep, bg }],
        ];
      }
    } else if (b.kind === "lantern") {
      const isLit = Boolean(typeof b.litUntil === "number" && now < b.litUntil);
      const brass = isLit ? pal.beacon : isCorrupt ? pal.voidRim : pal.brassHi;
      const dimBrass = isLit ? pal.brassHi : isCorrupt ? pal.voidDeep : pal.brassMid;
      const flameCol = isLit ? "#fff4d6" : isCorrupt ? pal.voidDreadHi : pal.beacon;
      if (b.variant === 0) {
        // Brass Celestial Buoy / Void Lantern (uniform 9-char width, center col 4)
        rows = [
          [{ text: isLit ? "  · + ·  " : "    +    ", color: brass }],
          [{ text: "  .-─-.  ", color: brass, bg }],
          [
            { text: isLit ? " ·(" : "  (", color: dimBrass, bg },
            { text: " ", color: dimBrass, bg },
            {
              id: `${pfx}-flame`,
              frames: isLit ? ["✦", "◉", "✦", "*"] : ["✦", "*", "◈", "*"],
              framesMs: isLit ? 320 : 780,
              color: flameCol,
              bg,
              bold: true,
            },
            { text: " ", color: dimBrass, bg },
            { text: isLit ? ")· " : ")  ", color: dimBrass, bg },
          ],
          [{ text: "  '-┬-'  ", color: dimBrass, bg }],
          [{ text: isLit ? "  · ✦ ·  " : "    ·    ", color: isLit ? pal.beacon : pal.voidDeep }],
        ];
      } else {
        // Ghost Telemetry Probe (uniform 11-char width, center col 5)
        rows = [
          [{ text: isLit ? "  ✦\\   /✦  " : "   \\   /   ", color: dimBrass }],
          [
            { text: "   -[", color: brass, bg },
            {
              id: `${pfx}-ping`,
              frames: isLit ? ["✦", "◈", "*", "✦"] : ["·", "◇", "·", " "],
              framesMs: isLit ? 340 : 840,
              color: isLit ? "#fff4d6" : isCorrupt ? pal.voidDreadHi : pal.voidTealHi,
              bg,
              bold: true,
            },
            { text: "]-   ", color: brass, bg },
          ],
          [{ text: "   / | \\   ", color: dimBrass }],
        ];
      }
    } else if (b.kind === "derelict") {
      const hullHi = isCorrupt ? pal.voidRim : pal.lunarHi;
      const hullMid = isCorrupt ? pal.voidDeep : pal.lunarMid;
      const blinkCol = isCorrupt ? pal.voidDreadHi : pal.voidEmberGlow;
      if (b.variant === 0) {
        // Broken wedge-hull frigate with dying SOS beacon (uniform 11-char width)
        rows = [
          [
            { text: "  ", color: hullMid },
            { text: isCorrupt ? "~/_--\\" : " /_--\\", color: hullHi, bg },
            { text: "   ", color: hullMid },
          ],
          [
            { text: isCorrupt ? " ~[" : "  [", color: hullHi, bg },
            { text: "=/", color: hullMid, bg },
            {
              id: `${pfx}-blink`,
              frames: ["·", "·", "·", "×", "·", " "],
              framesMs: 880,
              color: blinkCol,
              bg,
              bold: true,
            },
            { text: isCorrupt ? "-×]~ " : "--]  ", color: hullMid, bg },
          ],
          [
            { text: "  ", color: hullMid },
            { text: " \\__'/", color: hullMid, bg },
            { text: "   ", color: hullMid },
          ],
        ];
      } else if (b.variant === 1) {
        // Split centrifuge pod (uniform 11-char width)
        rows = [
          [{ text: "   .-==-.  ", color: hullHi, bg }],
          [
            { text: isCorrupt ? " ~<" : "  <", color: hullHi, bg },
            { text: ":=", color: hullMid, bg },
            {
              id: `${pfx}-blink`,
              frames: ["·", " ", "·", "*", "·", " "],
              framesMs: 1120,
              color: blinkCol,
              bg,
            },
            { text: isCorrupt ? "×>~  " : "/]   ", color: hullMid, bg },
          ],
          [{ text: "   '--\\_'  ", color: hullMid, bg }],
        ];
      } else if (b.variant === 2) {
        // Skeletal Solar-Sail Barge (uniform 13-char width)
        rows = [
          [{ text: "  \\  .─.  /  ", color: hullMid }],
          [
            { text: " ═══[", color: hullHi, bg },
            { text: "─", color: hullMid, bg },
            {
              id: `${pfx}-blink`,
              frames: ["+", "·", " ", "·"],
              framesMs: 980,
              color: blinkCol,
              bg,
            },
            { text: "─", color: hullMid, bg },
            { text: "]═══ ", color: hullHi, bg },
          ],
          [{ text: "  /  '─'  \\  ", color: pal.voidDeep }],
        ];
      } else {
        // Cracked Diving-Bell Ark with hollow porthole (uniform 9-char width)
        rows = [
          [{ text: "  .───.  ", color: hullHi, bg }],
          [
            { text: " / ", color: hullHi, bg },
            {
              id: `${pfx}-blink`,
              frames: ["(·)", "( )", "(×)", "( )"],
              framesMs: 1260,
              color: blinkCol,
              bg,
            },
            { text: " \\ ", color: hullMid, bg },
          ],
          [{ text: " |_=_=_| ", color: hullMid, bg }],
        ];
      }
    } else if (b.variant === 0) {
      // Asteroid 0: Heavy jagged 5-row basalt crag (uniform 10-char width)
      const hi = isCorrupt ? pal.voidBone : pal.rockHi;
      const mid = isCorrupt ? pal.voidRim : pal.rockMid;
      const sh = isCorrupt ? pal.voidDeep : pal.rockShade;
      rows = [
        [
          { text: "  ", color: hi },
          { text: ".-~-.", color: hi, bg },
          { text: "   ", color: sh },
        ],
        [
          { text: " ", color: hi },
          { text: "/ ", color: hi, bg },
          { text: isCorrupt ? "×" : "o", color: isCorrupt ? pal.voidEmberHi : mid, bg },
          { text: " .  \\", color: mid, bg },
          { text: " ", color: sh },
        ],
        [
          { text: "( ", color: hi, bg },
          {
            id: `${pfx}-tum`,
            frames: [" . o ", " o . ", "  .  ", " .  o"],
            framesMs: b.spinPeriod || 1350,
            color: isCorrupt ? pal.voidEmber : mid,
            bg,
          },
          { text: "  )", color: sh, bg },
        ],
        [
          { text: " ", color: mid },
          { text: "\\  .  /", color: sh, bg },
          { text: "  ", color: sh },
        ],
        [
          { text: "  ", color: sh },
          { text: "'---'", color: sh, bg },
          { text: "   ", color: sh },
        ],
      ];
    } else if (b.variant === 2) {
      // Asteroid 2: Hollowed porous bone-rock with flickering ember fissure (uniform 9-char width)
      const hi = isCorrupt ? pal.voidBone : pal.lunarHi;
      const sh = isCorrupt ? pal.voidDeep : pal.rockShade;
      rows = [
        [{ text: "  .-~-.  ", color: hi, bg }],
        [
          { text: " /  ", color: hi, bg },
          {
            id: `${pfx}-fis`,
            frames: [":", "×", "·", ":"],
            framesMs: 980,
            color: isCorrupt ? pal.voidDreadHi : pal.voidEmberHi,
            bg,
          },
          { text: "  \\ ", color: sh, bg },
        ],
        [{ text: " \\.  ./  ", color: sh, bg }],
        [{ text: "  '--'   ", color: sh, bg }],
      ];
    } else if (b.variant === 3) {
      // Asteroid 3: Twin tumbling binary rocklets (uniform 10-char width, both capped!)
      const hi = isCorrupt ? pal.voidRim : pal.rockHi;
      const sh = isCorrupt ? pal.voidDeep : pal.rockShade;
      rows = [
        [{ text: " .-.  .-. ", color: hi, bg }],
        [
          { text: "(", color: hi, bg },
          {
            id: `${pfx}-twin`,
            frames: ["o) · (·)", "·) · (o)", "o) . (·)"],
            framesMs: b.spinPeriod || 1200,
            color: isCorrupt ? pal.voidEmber : pal.rockMid,
            bg,
          },
          { text: " ", color: sh },
        ],
        [{ text: " '-'  '-' ", color: sh, bg }],
      ];
    } else if (b.variant === 4) {
      // Asteroid 4: Ringed iron-core fragment (exact 11-char symmetric grid)
      const hi = isCorrupt ? pal.voidRim : pal.ringMid;
      const core = isCorrupt ? pal.voidEmberHi : pal.lunarHi;
      rows = [
        [{ text: "   .───.   ", color: core, bg }],
        [
          { text: " ~─(", color: hi, bg },
          {
            id: `${pfx}-ring`,
            frames: [" o ", " · ", " * "],
            framesMs: b.spinPeriod || 1280,
            color: core,
            bg,
          },
          { text: ")─~ ", color: hi, bg },
        ],
        [{ text: "   '───'   ", color: pal.voidDeep, bg }],
      ];
    } else {
      // Asteroid 1: Compact tumbling mineral chunk (uniform 7-char width)
      const hi = isCorrupt ? pal.voidRim : pal.lunarHi;
      const mid = isCorrupt ? pal.voidEmber : pal.lunarMid;
      const sh = isCorrupt ? pal.voidDeep : pal.lunarShade;
      rows = [
        [{ text: " .--~. ", color: hi, bg }],
        [
          { text: "/", color: hi, bg },
          {
            id: `${pfx}-tum`,
            frames: [" o . ", " . o ", "  ·  "],
            framesMs: b.spinPeriod || 1150,
            color: mid,
            bg,
          },
          { text: "\\", color: sh, bg },
        ],
        [{ text: " '--'  ", color: sh, bg }],
      ];
    }

    const art = renderSculpture(`${pfx}-art`, rows, {
      fontSize: fBody,
      lineHeight: lhBody,
      color: pal.lunarMid,
    });
    const sz = measureSculpture(rows, fBody, lhBodyNum);
    els.push(
      div()
        .id(pfx)
        .absolute()
        .left(sx - sz.width / 2)
        .top(sy - sz.height / 2)
        .opacity(op)
        .bg(CLEAR)
        .cursor_pointer()
        .on_click((_e, cx) => {
          cx.stop_propagation();
          handlers?.onBodyClick?.(b.id, cx);
        })
        .child(art)
    );
  }
  return els;
}

// --- Layer 1C: The Deep Leviathans (3 Colossal Articulated Species — Opaque & Click-Reactive!) ---
export function renderAbyssalLeviathan(leviathan, pal, fgX = 0, fgY = 0, z = 1.0, vpW = 1440, vpH = 900, handlers = null, simNow = Date.now()) {
  if (!leviathan || !Array.isArray(leviathan.segments) || leviathan.segments.length === 0) return [];
  const bg = pal.canvas;
  const now = simNow;
  const shudder = now < (leviathan.shudderUntil || 0);
  const fadeIn = Math.min(1, Math.max(0, (now - (leviathan.spawnedAt ?? now)) / 2400));
  const fadeOut = Math.min(1, Math.max(0, ((leviathan.endsAt ?? now + 10000) - now) / 2400));
  const peakOp = shudder ? 0.78 : 0.58;
  const baseOp = Math.min(peakOp, fadeIn * fadeOut * peakOp);
  if (!Number.isFinite(baseOp) || baseOp < 0.04) return [];

  const fLev = Math.max(4, 12.5 * z);
  const lhLevNum = Math.max(5, 15 * z);
  const lhLev = `${lhLevNum.toFixed(2)}px`;
  const goingRight = leviathan.dir > 0;
  const species = leviathan.variant ?? 0;
  const segCount = leviathan.segments.length;
  const els = [];

  for (let s = 0; s < segCount; s++) {
    const seg = leviathan.segments[s];
    const sx = seg.x * z + fgX;
    const sy = seg.y * z + fgY;
    if (sx < -190 || sx > vpW + 190 || sy < -150 || sy > vpH + 150) continue;

    let rows;
    if (species === 1) {
      // Species 1: Crowned Void Eel / Seraph-Serpent (uniform-width segments + twin ember eyes)
      if (s === 0) {
        rows = goingRight
          ? [
              [{ text: "  .-~═~-.  ", color: pal.voidRim, bg }],
              [
                { text: " <  ", color: pal.voidRim, bg },
                { text: shudder ? "◉◉" : "··", color: pal.voidEmberHi, bg, bold: true },
                { text: " ══> ", color: pal.voidBone, bg },
              ],
              [{ text: "  '-~═~-'  ", color: pal.voidRim, bg }],
            ]
          : [
              [{ text: "  .-~═~-.  ", color: pal.voidRim, bg }],
              [
                { text: " <══ ", color: pal.voidBone, bg },
                { text: shudder ? "◉◉" : "··", color: pal.voidEmberHi, bg, bold: true },
                { text: "  > ", color: pal.voidRim, bg },
              ],
              [{ text: "  '-~═~-'  ", color: pal.voidRim, bg }],
            ];
      } else if (s < segCount - 1) {
        rows = [
          [{ text: s % 2 === 1 ? "   ~ · ~   " : "   · ~ ·   ", color: pal.voidDeep }],
          [
            { text: " ~( ", color: pal.voidRim, bg },
            { text: s % 2 === 1 ? "═◈═" : "───", color: shudder ? pal.voidEmberHi : pal.voidTealHi, bg },
            { text: " )~ ", color: pal.voidRim, bg },
          ],
          [{ text: s % 2 === 1 ? "   ' ~ '   " : "   · ~ ·   ", color: pal.voidDeep }],
        ];
      } else {
        rows = [
          [{ text: goingRight ? "·  ~~─" : "─~~  ·", color: pal.voidDeep }],
          [{ text: goingRight ? " · ~~~" : "~~~ · ", color: pal.voidRim }],
        ];
      }
    } else if (species === 2) {
      // Species 2: Dreadnought Whale-Husk (uniform 12-char armored segments + cold-teal rib slits)
      if (s === 0) {
        rows = goingRight
          ? [
              [{ text: " .──════──. ", color: pal.voidObeliskHi, bg }],
              [
                { text: "( ", color: pal.voidObeliskMid, bg },
                { text: "≡≡  ", color: pal.voidDeep, bg },
                { text: shudder ? "◉" : "◈", color: pal.voidTealHi, bg, bold: true },
                { text: "   \\ ", color: pal.voidObeliskHi, bg },
              ],
              [{ text: " '──════──' ", color: pal.voidObeliskMid, bg }],
            ]
          : [
              [{ text: " .──════──. ", color: pal.voidObeliskHi, bg }],
              [
                { text: " /   ", color: pal.voidObeliskHi, bg },
                { text: shudder ? "◉" : "◈", color: pal.voidTealHi, bg, bold: true },
                { text: "  ≡≡", color: pal.voidDeep, bg },
                { text: " )", color: pal.voidObeliskMid, bg },
              ],
              [{ text: " '──════──' ", color: pal.voidObeliskMid, bg }],
            ];
      } else if (s < segCount - 1) {
        rows = [
          [{ text: " .─══════─. ", color: pal.voidObeliskMid, bg }],
          [
            { text: "[  ", color: pal.voidObeliskHi, bg },
            { text: s === 1 ? "║·║·║" : "│·│·│", color: pal.voidTealHi, bg },
            { text: "  ] ", color: pal.voidObeliskHi, bg },
          ],
          [{ text: " '─══════─' ", color: pal.voidDeep, bg }],
        ];
      } else {
        rows = [
          [{ text: goingRight ? " · ══\\" : "/══ · ", color: pal.voidObeliskMid, bg }],
          [{ text: goingRight ? " · ══/" : "\\══ · ", color: pal.voidDeep, bg }],
        ];
      }
    } else {
      // Species 0: Bone-Ribbed Abyssal Leviathan (uniform 12-char segments + crimson slit eye)
      if (s === 0) {
        rows = goingRight
          ? [
              [{ text: "  .-====-.  ", color: pal.voidRim, bg }],
              [
                { text: " (  ", color: pal.voidDeep, bg },
                { text: shudder ? "◉  ◉" : "·  ◉", color: pal.voidEmberHi, bg, bold: shudder },
                { text: "  > ", color: pal.voidBone, bg },
              ],
              [{ text: "  '-====-'  ", color: pal.voidRim, bg }],
            ]
          : [
              [{ text: "  .-====-.  ", color: pal.voidRim, bg }],
              [
                { text: " <  ", color: pal.voidBone, bg },
                { text: shudder ? "◉  ◉" : "◉  ·", color: pal.voidEmberHi, bg, bold: shudder },
                { text: "  ) ", color: pal.voidDeep, bg },
              ],
              [{ text: "  '-====-'  ", color: pal.voidRim, bg }],
            ];
      } else if (s < segCount - 1) {
        rows = [
          [{ text: "  .─(  )─.  ", color: pal.voidDeep, bg }],
          [
            { text: "  ( ", color: pal.voidRim, bg },
            { text: s === 1 ? "════" : "────", color: pal.voidBone, bg },
            { text: " )  ", color: pal.voidRim, bg },
          ],
          [{ text: "  '─(  )─'  ", color: pal.voidDeep, bg }],
        ];
      } else {
        rows = [
          [{ text: goingRight ? "·  ~─" : "─~  ·", color: pal.voidDeep }],
          [{ text: goingRight ? " · ~~" : "~~ · ", color: pal.voidRim }],
        ];
      }
    }

    const segOp = Number(Math.max(0.14, baseOp * (1 - s * (species === 1 ? 0.09 : 0.12))).toFixed(2));
    const art = renderSculpture(`orrery-lev-${leviathan.id}-s${s}-art`, rows, {
      fontSize: fLev,
      lineHeight: lhLev,
      color: pal.voidRim,
    });
    const segSz = measureSculpture(rows, fLev, lhLevNum);
    let segNode = div()
      .id(`orrery-lev-${leviathan.id}-s${s}`)
      .absolute()
      .left(sx - segSz.width / 2)
      .top(sy - segSz.height / 2)
      .opacity(segOp)
      .bg(CLEAR)
      .child(art);
    if (s <= 1) {
      segNode = segNode
        .cursor_pointer()
        .on_click((_e, cx) => {
          cx.stop_propagation();
          handlers?.onLeviathanClick?.(cx);
        });
    }
    els.push(segNode);
  }
  return els;
}

// --- Layer 1D: Persistent Scars, Gravitational Shockwaves, Shatter Bursts & Resonance Rings ---
export function renderCosmicScars(scars, pal, fgX = 0, fgY = 0, z = 1.0, vpW = 1440, vpH = 900, simNow = Date.now()) {
  if (!Array.isArray(scars) || scars.length === 0) return [];
  const now = simNow;
  const els = [];
  const fRing = Math.max(4, 12 * z);
  const lhRingNum = Math.max(5, 15 * z);
  const lhRing = `${lhRingNum.toFixed(2)}px`;
  const pad = 180 * z + 80;

  const pushCenteredScar = (pfx, rows, sx, sy, op, color, offsetY = 0) => {
    const art = renderSculpture(`${pfx}-art`, rows, { fontSize: fRing, lineHeight: lhRing, color });
    const sz = measureSculpture(rows, fRing, lhRingNum);
    els.push(
      div()
        .id(pfx)
        .absolute()
        .left(sx - sz.width / 2)
        .top(sy - sz.height / 2 + offsetY)
        .opacity(op)
        .bg(CLEAR)
        .child(art)
    );
  };

  for (const sc of scars) {
    if (!sc || now >= sc.endsAt) continue;
    const sx = sc.x * z + fgX;
    const sy = sc.y * z + fgY;
    if (sx < -pad || sx > vpW + pad || sy < -pad || sy > vpH + pad) continue;
    const startAt = sc.createdAt ?? sc.spawnedAt ?? now;
    const total = Math.max(1, (sc.endsAt ?? startAt + 1000) - startAt);
    const prog = Math.max(0, Math.min(1, (now - startAt) / total));
    const pfx = `orrery-scar-${sc.id}`;

    if (sc.kind === "dust-wake") {
      const op = Number((0.76 * (1 - prog)).toFixed(2));
      const rows =
        prog < 0.45
          ? [[{ text: " ·  ✦  · ", color: pal.beacon }], [{ text: "·  *  ·  ", color: pal.starCool }]]
          : [[{ text: "·   +   ·", color: pal.starCool }], [{ text: "  ·   ·  ", color: pal.starMid }]];
      pushCenteredScar(pfx, rows, sx, sy, op, pal.starCool);
      continue;
    }

    if (sc.kind === "rift-scar") {
      const op = Number((0.34 * (1 - prog * 0.85)).toFixed(2));
      const rows = [
        [{ text: "  · ░ ·  ", color: pal.voidDeep }],
        [
          {
            id: `${pfx}-w`,
            frames: ["░ · × · ░", "· ░ : ░ ·", "░ · · · ░"],
            framesMs: 740,
            color: pal.voidRim,
          },
        ],
        [{ text: "  ' ░ '  ", color: pal.voidDeep }],
      ];
      pushCenteredScar(pfx, rows, sx, sy, op, pal.voidRim);
      continue;
    }

    if (sc.kind === "impact") {
      const col = sc.variant === 1 ? pal.voidEmberHi : pal.beacon;
      const op = Number((0.92 * (1 - prog)).toFixed(2));
      const stage = prog < 0.35 ? 0 : prog < 0.7 ? 1 : 2;
      const rows =
        stage === 0
          ? [[{ text: " \\ | / ", color: col, bold: true }], [{ text: " - * - ", color: "#fff0d6", bold: true }], [{ text: " / | \\ ", color: col, bold: true }]]
          : stage === 1
            ? [[{ text: "·  +  ·", color: col }], [{ text: "+  ×  +", color: col }], [{ text: "·  +  ·", color: col }]]
            : [[{ text: "·     ·", color: pal.starMid }], [{ text: "   ·   ", color: pal.starDust }], [{ text: "·     ·", color: pal.starMid }]];
      pushCenteredScar(pfx, rows, sx, sy, op, col);
      continue;
    }

    if (sc.kind === "bh-jet") {
      // Twin relativistic polar jets erupting symmetrically above & below the Singularity
      const hot = sc.variant === 1;
      const coreCol = hot ? "#fff0d6" : pal.voidEmberGlow;
      const beamCol = hot ? pal.voidDreadHi : pal.voidEmberHi;
      const op = Number((0.92 * (1 - prog * 0.85)).toFixed(2));
      const stage = prog < 0.25 ? 0 : prog < 0.55 ? 1 : prog < 0.8 ? 2 : 3;
      const topRows =
        stage === 0
          ? [[{ text: "  ·  ", color: beamCol }], [{ text: "  |  ", color: coreCol, bold: true }], [{ text: "  ║  ", color: coreCol, bold: true }]]
          : stage === 1
            ? [
                [{ text: "  ✦  ", color: coreCol, bold: true }],
                [{ text: "  :  ", color: beamCol }],
                [{ text: " ·|· ", color: beamCol }],
                [{ text: "  ║  ", color: coreCol, bold: true }],
                [{ text: " /║\\ ", color: beamCol }],
              ]
            : stage === 2
              ? [
                  [{ text: "· * ·", color: beamCol }],
                  [{ text: "  :  ", color: pal.voidRim }],
                  [{ text: "  |  ", color: beamCol }],
                  [{ text: "  :  ", color: pal.voidRim }],
                  [{ text: "  ·  ", color: pal.voidDeep }],
                ]
              : [
                  [{ text: "  ·  ", color: pal.voidDeep }],
                  [{ text: "  '  ", color: pal.voidRim }],
                  [{ text: "  ·  ", color: pal.voidDeep }],
                ];
      const botRows = topRows.slice().reverse();
      const topSz = measureSculpture(topRows, fRing, lhRingNum);
      const topArt = renderSculpture(`${pfx}-jet-t`, topRows, { fontSize: fRing, lineHeight: lhRing, color: beamCol });
      const botArt = renderSculpture(`${pfx}-jet-b`, botRows, { fontSize: fRing, lineHeight: lhRing, color: beamCol });
      els.push(
        div()
          .id(`${pfx}-top`)
          .absolute()
          .left(sx - topSz.width / 2)
          .top(sy - 62 * z - topSz.height)
          .opacity(op)
          .bg(CLEAR)
          .child(topArt),
        div()
          .id(`${pfx}-bot`)
          .absolute()
          .left(sx - topSz.width / 2)
          .top(sy + 58 * z)
          .opacity(op)
          .bg(CLEAR)
          .child(botArt)
      );
      continue;
    }

    if (sc.kind === "obelisk-beam") {
      const op = Number((0.90 * (1 - prog * 0.85)).toFixed(2));
      const stage = prog < 0.3 ? 0 : prog < 0.65 ? 1 : 2;
      const rows =
        stage === 0
          ? [
              [{ text: "   ✦   ", color: "#d6fff6", bold: true }],
              [{ text: "   |   ", color: pal.voidTealHi }],
              [{ text: "  ·◈·  ", color: pal.voidTealHi, bold: true }],
              [{ text: "   :   ", color: pal.voidTeal }],
              [{ text: "   |   ", color: pal.voidTealHi }],
            ]
          : stage === 1
            ? [
                [{ text: " · ◇ · ", color: pal.voidTealHi }],
                [{ text: "   :   ", color: pal.voidTeal }],
                [{ text: "  ✦|✦  ", color: "#d6fff6", bold: true }],
                [{ text: "   :   ", color: pal.voidTeal }],
                [{ text: " · · · ", color: pal.voidRim }],
              ]
            : [
                [{ text: " ·   · ", color: pal.voidTeal }],
                [{ text: "   ·   ", color: pal.voidRim }],
                [{ text: "   '   ", color: pal.voidDeep }],
              ];
      const riseY = prog * 36 * z;
      pushCenteredScar(pfx, rows, sx, sy, op, pal.voidTealHi, -36 * z - riseY);
      continue;
    }

    if (sc.kind === "bone-echo") {
      const op = Number((0.82 * (1 - prog * 0.85)).toFixed(2));
      const stage = prog < 0.35 ? 0 : prog < 0.7 ? 1 : 2;
      const rows =
        stage === 0
          ? [
              [{ text: "   .-'   '-.   ", color: pal.voidBone }],
              [{ text: " .(  ·   ·  ). ", color: pal.voidRim }],
              [{ text: "   '-.   .-'   ", color: pal.voidDeep }],
            ]
          : stage === 1
            ? [
                [{ text: " .-'       '-. ", color: pal.voidBone }],
                [{ text: "(   ·  ·  ·   )", color: pal.voidRim }],
                [{ text: " '-.       .-' ", color: pal.voidDeep }],
              ]
            : [
                [{ text: "·   '     '   ·", color: pal.voidRim }],
                [{ text: "  ·    .    ·  ", color: pal.voidDeep }],
              ];
      const riseY = prog * 26 * z;
      pushCenteredScar(pfx, rows, sx, sy, op, pal.voidBone, -riseY);
      continue;
    }

    if (sc.kind === "dyson-arc") {
      const op = Number((0.95 * (1 - prog * 0.8)).toFixed(2));
      const stage = Math.min(3, Math.floor(prog * 4));
      const rows =
        stage === 0
          ? [
              [{ text: "  ~=/\\*=~  ", color: "#fff0d6", bold: true }],
              [{ text: "  *  \\/  * ", color: pal.beacon, bold: true }],
              [{ text: "  ~\\/*=~   ", color: pal.ringHi }],
            ]
          : stage === 1
            ? [
                [{ text: "· ~/\\/\\~ ·", color: pal.beacon, bold: true }],
                [{ text: "  =*  *=  ", color: "#fff0d6", bold: true }],
                [{ text: "· ~\\/\\/~ ·", color: pal.ringMid }],
              ]
            : stage === 2
              ? [
                  [{ text: "  · + · + ", color: pal.ringHi }],
                  [{ text: " +  *   · ", color: pal.beacon }],
                  [{ text: " ·   +  · ", color: pal.ringDim }],
                ]
              : [
                  [{ text: "  ·   ·   ", color: pal.ringDim }],
                  [{ text: "    ·   · ", color: pal.starDust }],
                ];
      pushCenteredScar(pfx, rows, sx, sy, op, pal.beacon);
      continue;
    }

    if (sc.kind === "radio-ping") {
      const op = Number((0.88 * (1 - prog * 0.85)).toFixed(2));
      const spread = (24 + prog * 115) * z;
      const stage = prog < 0.35 ? 0 : prog < 0.7 ? 1 : 2;
      const leftTxt = stage === 0 ? "(((" : stage === 1 ? "( ( (" : "· ( ·";
      const rightTxt = stage === 0 ? ")))" : stage === 1 ? ") ) )" : "· ) ·";
      const col = stage === 0 ? "#d6fff6" : pal.voidTealHi;
      const leftW = [...leftTxt].length * fRing * 0.6;
      const halfH = lhRingNum * 0.5;
      els.push(
        div()
          .id(`${pfx}-l`)
          .absolute()
          .left(sx - spread - leftW)
          .top(sy - halfH)
          .opacity(op)
          .font_family(MONO)
          .text_size(fRing)
          .line_height(lhRing)
          .font_bold()
          .text_color(col)
          .bg(CLEAR)
          .whitespace_nowrap()
          .child(leftTxt),
        div()
          .id(`${pfx}-r`)
          .absolute()
          .left(sx + spread)
          .top(sy - halfH)
          .opacity(op)
          .font_family(MONO)
          .text_size(fRing)
          .line_height(lhRing)
          .font_bold()
          .text_color(col)
          .bg(CLEAR)
          .whitespace_nowrap()
          .child(rightTxt)
      );
      continue;
    }

    if (sc.kind === "astro-align") {
      const op = Number((0.90 * (1 - prog * 0.82)).toFixed(2));
      const stage = Math.min(3, Math.floor(prog * 4));
      const rows =
        stage === 0
          ? [
              [{ text: "     |     ", color: pal.beacon }],
              [{ text: "   · + ·   ", color: pal.ringHi }],
              [{ text: " ──  ◈  ── ", color: "#fff0d6", bold: true }],
              [{ text: "   · + ·   ", color: pal.ringHi }],
              [{ text: "     |     ", color: pal.beacon }],
            ]
          : stage === 1
            ? [
                [{ text: "  \\  ·  /  ", color: pal.voidTealHi }],
                [{ text: "   \\   /   ", color: pal.beacon }],
                [{ text: " ·   ✦   · ", color: "#fff0d6", bold: true }],
                [{ text: "   /   \\   ", color: pal.beacon }],
                [{ text: "  /  ·  \\  ", color: pal.voidTealHi }],
              ]
            : stage === 2
              ? [
                  [{ text: "     ·     ", color: pal.ringHi }],
                  [{ text: " ·       · ", color: pal.voidTealHi }],
                  [{ text: "·    ◇    ·", color: pal.beacon }],
                  [{ text: " ·       · ", color: pal.voidTealHi }],
                  [{ text: "     ·     ", color: pal.ringHi }],
                ]
              : [
                  [{ text: "·         ·", color: pal.ringDim }],
                  [{ text: "     ·     ", color: pal.voidTeal }],
                  [{ text: "·         ·", color: pal.ringDim }],
                ];
      pushCenteredScar(pfx, rows, sx, sy, op, pal.beacon);
      continue;
    }

    if (sc.kind === "gate-breach") {
      const op = Number((0.92 * (1 - prog * 0.82)).toFixed(2));
      const stage = Math.min(3, Math.floor(prog * 4));
      const rows =
        stage === 0
          ? [
              [{ text: " ░▒▓▒░ ", color: pal.voidDreadHi, bold: true }],
              [{ text: " ▒▓◈▓▒ ", color: "#fff0d6", bold: true }],
              [{ text: " ░▒▓▒░ ", color: pal.voidTealHi }],
              [{ text: "  ░▒░  ", color: pal.voidRim }],
            ]
          : stage === 1
            ? [
                [{ text: " ·░▒░· ", color: pal.voidRim }],
                [{ text: " ░▒×▒░ ", color: pal.voidEmberHi, bold: true }],
                [{ text: " ▒░◈░▒ ", color: pal.voidTealHi }],
                [{ text: " ·░▒░· ", color: pal.voidRim }],
              ]
            : stage === 2
              ? [
                  [{ text: "  ·░·  ", color: pal.voidRim }],
                  [{ text: " · ▒ · ", color: pal.voidTealHi }],
                  [{ text: "  ·░·  ", color: pal.voidDeep }],
                ]
              : [[{ text: " · · · ", color: pal.voidDeep }]];
      pushCenteredScar(pfx, rows, sx, sy, op, pal.voidRim);
      continue;
    }

    if (sc.kind === "ark-sos") {
      const op = Number((0.94 * (1 - prog * 0.78)).toFixed(2));
      const riseY = prog * 22 * z;
      const blink = Math.floor(prog * 7) % 2 === 0;
      const rows = [
        [
          {
            text: blink ? "· · ·   — — —   · · ·" : "  ·   ·   —   ·   ·  ",
            color: blink ? "#fff0d6" : pal.beacon,
            bold: blink,
          },
        ],
        [{ text: "        \\ | /        ", color: pal.ringMid }],
      ];
      pushCenteredScar(pfx, rows, sx, sy, op, pal.beacon, -riseY);
      continue;
    }

    if (sc.kind === "hull-breach") {
      const col = sc.variant === 1 ? pal.voidEmberHi : pal.beacon;
      const op = Number((0.92 * (1 - prog * 0.85)).toFixed(2));
      const stage = prog < 0.35 ? 0 : prog < 0.7 ? 1 : 2;
      const rows =
        stage === 0
          ? [
              [{ text: "  *  / ~ ", color: "#fff0d6", bold: true }],
              [{ text: " ~░*═+  ·", color: col, bold: true }],
              [{ text: "   \\  *  ", color: pal.voidEmberGlow }],
            ]
          : stage === 1
            ? [
                [{ text: "·  ~   + ", color: col }],
                [{ text: " ░  ·  ~ ", color: pal.lunarMid }],
                [{ text: "  ·  +  ·", color: pal.voidEmber }],
              ]
            : [
                [{ text: "·   ~   ·", color: pal.starMid }],
                [{ text: "  ·   ·  ", color: pal.starDust }],
              ];
      pushCenteredScar(pfx, rows, sx, sy, op, col);
      continue;
    }

    if (sc.kind === "rune-shatter") {
      // Razor-symmetric 7-char expanding diamond burst
      const col = sc.variant === 1 ? pal.voidEmberHi : pal.voidTealHi;
      const hiCol = sc.variant === 1 ? "#fff0d6" : "#d6fff6";
      const op = Number((0.92 * (1 - prog * 0.85)).toFixed(2));
      const stage = prog < 0.3 ? 0 : prog < 0.65 ? 1 : 2;
      const rows =
        stage === 0
          ? [
              [{ text: "   ^   ", color: hiCol, bold: true }],
              [{ text: "  <◈>  ", color: hiCol, bold: true }],
              [{ text: "   v   ", color: col }],
            ]
          : stage === 1
            ? [
                [{ text: "   ^   ", color: col }],
                [{ text: " / · \\ ", color: col }],
                [{ text: "<  ✦  >", color: hiCol, bold: true }],
                [{ text: " \\ · / ", color: col }],
                [{ text: "   v   ", color: pal.voidRim }],
              ]
            : [
                [{ text: "   ·   ", color: col }],
                [{ text: "·  ◇  ·", color: pal.voidRim }],
                [{ text: "   ·   ", color: pal.voidDeep }],
              ];
      pushCenteredScar(pfx, rows, sx, sy, op, col);
      continue;
    }

    if (sc.kind === "lantern-flare") {
      const op = Number((0.95 * (1 - prog * 0.8)).toFixed(2));
      const stage = prog < 0.35 ? 0 : prog < 0.7 ? 1 : 2;
      const rows =
        stage === 0
          ? [
              [{ text: "    |    ", color: pal.beacon }],
              [{ text: " ── ✦ ── ", color: "#fff4d6", bold: true }],
              [{ text: "    |    ", color: pal.beacon }],
            ]
          : stage === 1
            ? [
                [{ text: "  · + ·  ", color: pal.beacon }],
                [{ text: " ·  *  · ", color: "#fff4d6", bold: true }],
                [{ text: "  · + ·  ", color: pal.ringMid }],
              ]
            : [
                [{ text: "·   ·   ·", color: pal.ringDim }],
                [{ text: "    ·    ", color: pal.starMid }],
              ];
      pushCenteredScar(pfx, rows, sx, sy, op, pal.beacon);
      continue;
    }

    if (sc.kind === "abyss-ink") {
      const inkCol = sc.variant === 2 ? pal.voidTealHi : sc.variant === 1 ? pal.voidRim : pal.voidEmber;
      const op = Number((0.80 * (1 - prog * 0.85)).toFixed(2));
      const stage = prog < 0.35 ? 0 : prog < 0.7 ? 1 : 2;
      const rows =
        stage === 0
          ? [
              [{ text: "  ░ ▒ ~  ", color: inkCol }],
              [{ text: " ▒▓ ~ ░▒ ", color: pal.voidRim }],
              [{ text: "  ~ ░ ▒  ", color: pal.voidDeep }],
            ]
          : stage === 1
            ? [
                [{ text: "· ░  ~  ░ ·", color: inkCol }],
                [{ text: " ~ ░ · ▒ ~ ", color: pal.voidRim }],
                [{ text: "· ~  ░  · ·", color: pal.voidDeep }],
              ]
            : [
                [{ text: "·  ~   ·  ·", color: pal.voidDeep }],
                [{ text: "  ·   ~  · ", color: pal.voidRim }],
              ];
      pushCenteredScar(pfx, rows, sx, sy, op, inkCol);
      continue;
    }

    if (sc.kind === "shield-glint") {
      const col = sc.variant === 1 ? pal.beacon : pal.doneHi;
      const op = Number((0.72 * (1 - prog)).toFixed(2));
      const rows =
        prog < 0.45
          ? [[{ text: "· )✦( ·", color: col, bold: true }], [{ text: " · ~ · ", color: pal.starCool }]]
          : [[{ text: "·  ·  ·", color: col }]];
      pushCenteredScar(pfx, rows, sx, sy, op, col);
      continue;
    }

    if (sc.kind === "skirmish-hit") {
      const col = sc.variant === 1 ? pal.voidEmberHi : pal.beacon;
      const op = Number((0.86 * (1 - prog)).toFixed(2));
      const glyph = prog < 0.4 ? "✦" : prog < 0.75 ? "+" : "·";
      els.push(
        div()
          .id(pfx)
          .absolute()
          .left(sx - fRing * 0.3)
          .top(sy - lhRingNum * 0.5)
          .opacity(op)
          .font_family(MONO)
          .text_size(fRing)
          .line_height(lhRing)
          .font_bold()
          .text_color(col)
          .bg(CLEAR)
          .child(glyph)
      );
      continue;
    }

    // Exclusively for `done-ripple` (Agent working -> done): crisp circular ASCII star-halo
    const ringCol = sc.kind === "done-ripple" ? pal.doneHi : pal.voidTealHi;
    const op = Number((0.72 * (1 - prog * 0.9)).toFixed(2));
    const stageIdx = Math.min(3, Math.floor(prog * 4));
    const haloStages = [
      ["     .─✦─.     ", "   (       )   ", "     '───'     "],
      ["    . - - .    ", "  (   · ·   )  ", " (           ) ", "  (         )  ", "    ' - - '    "],
      ["  ·  . - .  ·  ", " (           ) ", "·             ·", " (           ) ", "  ·  ' - '  ·  "],
      ["·      ·      ·", "               ", "·             ·", "               ", "·      ·      ·"],
    ];
    const rows = haloStages[stageIdx].map((ln) => [{ text: ln, color: ringCol }]);
    pushCenteredScar(pfx, rows, sx, sy, op, ringCol);
  }
  return els;
}

function boltGlyph(vx, vy, heavy = false) {
  const a = ((Math.atan2(vy, vx) % Math.PI) + Math.PI) % Math.PI;
  if (a < 0.38 || a >= 2.76) return heavy ? "═" : "─";
  if (a < 1.18) return heavy ? "╲" : "\\";
  if (a < 1.96) return heavy ? "┃" : "|";
  return heavy ? "╱" : "/";
}

// --- Layer 1F: Distant Living-Cosmos Encounters (Skirmishes, Convoys, Duels, Salvage & Couriers) ---
export function renderSpaceEncounters(encounters, pal, fgX = 0, fgY = 0, z = 1.0, vpW = 1440, vpH = 900, simNow = Date.now()) {
  if (!Array.isArray(encounters) || encounters.length === 0) return [];
  const els = [];
  const fShip = Math.max(3.5, 10.5 * z);
  const lhShipNum = Math.max(4.5, 13 * z);
  const lhShip = `${lhShipNum.toFixed(2)}px`;
  const fBolt = Math.max(3.5, 10 * z);
  const lhBoltNum = Math.max(4.5, 12.5 * z);
  const lhBolt = `${lhBoltNum.toFixed(2)}px`;
  const boltHalfW = fBolt * 0.3;
  const boltHalfH = lhBoltNum * 0.5;
  const pad = 160 * z + 80;

  for (const enc of encounters) {
    if (!enc || simNow >= enc.endsAt) continue;
    const isCourier = enc.kind === "courier";
    const fadeIn = Math.min(1, Math.max(0, (simNow - enc.spawnedAt) / (isCourier ? 600 : 1400)));
    const fadeOut = Math.min(1, Math.max(0, (enc.endsAt - simNow) / (isCourier ? 700 : 1600)));
    const encOp = Number(((isCourier ? 0.68 : 0.74) * fadeIn * fadeOut).toFixed(2));
    if (encOp < 0.04) continue;

    // Render subtle salvage tractor beams (`· · ·`) when a Salvage Tug is harvesting debris
    for (let bmIdx = 0; bmIdx < (enc.beams || []).length; bmIdx++) {
      const bm = enc.beams[bmIdx];
      const steps = 4;
      for (let st = 1; st <= steps; st++) {
        const frac = st / (steps + 1);
        const bx = (bm.x0 + (bm.x1 - bm.x0) * frac) * z + fgX;
        const by = (bm.y0 + (bm.y1 - bm.y0) * frac) * z + fgY;
        if (bx < -20 || bx > vpW + 20 || by < -20 || by > vpH + 20) continue;
        els.push(
          div()
            .id(`orrery-enc-${enc.id}-bm${bmIdx}-${st}`)
            .absolute()
            .left(bx - boltHalfW)
            .top(by - boltHalfH)
            .opacity(Number((encOp * 0.62).toFixed(2)))
            .font_family(MONO)
            .text_size(fBolt)
            .line_height(lhBolt)
            .text_color(pal.doneHi)
            .bg(CLEAR)
            .child(st % 2 === 0 ? "·" : ":")
        );
      }
    }

    // Render craft silhouettes by faction & vessel role (centered cleanly!)
    for (const ship of enc.ships || []) {
      if (!ship || ship.dead) continue;
      const sx = ship.x * z + fgX;
      const sy = ship.y * z + fgY;
      if (sx < -pad || sx > vpW + pad || sy < -pad || sy > vpH + pad) continue;

      const isVoid = ship.faction === "void";
      const isSalvage = ship.faction === "salvage";
      const isCourierShip = ship.faction === "courier";
      const facingRight = (ship.vx || 0) >= 0;
      const isLeader = ship.id % 2 === 0;
      let shipGlyph;
      let shipCol;
      let trailCol;
      if (isCourierShip) {
        shipGlyph = facingRight ? "·✦>" : "<✦·";
        shipCol = pal.doneHi;
        trailCol = pal.starWarm;
      } else if (isSalvage) {
        shipGlyph = facingRight ? "[═+═>" : "<═+═]";
        shipCol = pal.beacon;
        trailCol = pal.doneHi;
      } else if (ship.role === "freighter") {
        shipGlyph = facingRight ? "[═▓═]>" : "<[═▓═]";
        shipCol = pal.starWarm;
        trailCol = pal.starCool;
      } else if (ship.role === "flagship") {
        shipGlyph = isVoid
          ? facingRight ? "={╬✦>" : "<✦╬}="
          : facingRight ? "<=╬═>" : "<═╬=>";
        shipCol = isVoid ? pal.voidEmberHi : pal.doneHi;
        trailCol = isVoid ? pal.voidRim : pal.starCool;
      } else {
        shipGlyph = isVoid
          ? isLeader
            ? facingRight ? "={✦>" : "<✦}="
            : facingRight ? "={>" : "<}="
          : isLeader
            ? facingRight ? "═◈>" : "<◈═"
            : facingRight ? "─◈>" : "<◈─";
        shipCol = isVoid ? pal.voidEmberHi : pal.doneHi;
        trailCol = isVoid ? pal.voidRim : pal.starCool;
      }
      const shipW = [...shipGlyph].length * fShip * 0.6;
      const hitFlash = simNow < (ship.hitUntil || 0);

      // Centered thruster trail dots
      for (let ti = 0; ti < (ship.trail || []).length; ti++) {
        const pt = ship.trail[ti];
        const tsx = pt.x * z + fgX;
        const tsy = pt.y * z + fgY;
        if (tsx < -20 || tsx > vpW + 20 || tsy < -20 || tsy > vpH + 20) continue;
        const frac = (ti + 1) / (ship.trail.length + 1);
        els.push(
          div()
            .id(`orrery-enc-${enc.id}-s${ship.id}-tr-${ti}`)
            .absolute()
            .left(tsx - boltHalfW)
            .top(tsy - boltHalfH)
            .opacity(Number((encOp * 0.45 * frac).toFixed(2)))
            .font_family(MONO)
            .text_size(fBolt)
            .line_height(lhBolt)
            .text_color(trailCol)
            .bg(CLEAR)
            .child("·")
        );
      }

      els.push(
        div()
          .id(`orrery-enc-${enc.id}-s${ship.id}`)
          .absolute()
          .left(sx - shipW / 2)
          .top(sy - lhShipNum / 2)
          .opacity(encOp)
          .font_family(MONO)
          .text_size(fShip)
          .line_height(lhShip)
          .font_bold()
          .text_color(hitFlash ? "#fff0d6" : shipCol)
          .bg(isCourierShip ? CLEAR : pal.canvas)
          .whitespace_nowrap()
          .child(shipGlyph)
      );
    }

    // Render live directional ASCII tracer bolts (centered cleanly!)
    for (const bolt of enc.bolts || []) {
      if (!bolt || simNow >= bolt.endsAt) continue;
      const bx = bolt.x * z + fgX;
      const by = bolt.y * z + fgY;
      if (bx < -20 || bx > vpW + 20 || by < -20 || by > vpH + 20) continue;
      const col = bolt.faction === "void" ? pal.voidEmberGlow : pal.beacon;
      els.push(
        div()
          .id(`orrery-enc-${enc.id}-b${bolt.id}`)
          .absolute()
          .left(bx - boltHalfW)
          .top(by - boltHalfH)
          .opacity(Number(Math.min(0.92, encOp * (bolt.heavy ? 1.25 : 1.15)).toFixed(2)))
          .font_family(MONO)
          .text_size(fBolt)
          .line_height(lhBolt)
          .font_bold()
          .text_color(col)
          .bg(CLEAR)
          .child(boltGlyph(bolt.vx, bolt.vy, Boolean(bolt.heavy)))
      );
    }
  }
  return els;
}
