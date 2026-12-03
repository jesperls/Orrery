// Orrery Cosmos — Layer 0 (Deep-Space Starfield, Tidal Lensing, Silence Pockets) & Layer 0.5 (12 Zoom Constellations).
import { div } from "gpui-kit";
import { CLEAR, MONO, renderSculpture } from "../ascii.js";
import { SKY_REF_H, SKY_REF_W, SMALL_FONT, TINY_FONT } from "./palette.js";

// --- Organic Multi-Depth Deep-Space Starfield & Wordless Distant Clusters ---

// 58 organically distributed stars across 3 visual tiers spanning an expanded
// sky field (`-600..vpW+600`, `-450..vpH+450`) so panning never hits an empty edge:
//   - "dust" : distant fine dust (`.` / `'`)
//   - "mid"  : cool starlight (`·` / `+`)
//   - "warm" / "cool" : subtle hero stars (`*`) twinkling softly on varied async periods
// 8 scattered "wrong" stars carry a long-cycle `glitch` spec (`.frames`) that stays
// calm ~88% of the time before briefly flickering into `×`, crimson/violet `*`, or
// vanishing `" "` — keeping the sky uncluttered yet subtly alive and uncanny.
const STAR_CATALOG = [
  // Core viewport distant fine dust (15)
  { fx: 0.03, fy: 0.11, ch: ".", tier: "dust" },
  { fx: 0.08, fy: 0.27, ch: "'", tier: "dust" },
  { fx: 0.14, fy: 0.07, ch: ".", tier: "dust", glitch: { kind: "vanish", ms: 470, len: 19, at: [14] } },
  { fx: 0.21, fy: 0.18, ch: "'", tier: "dust" },
  { fx: 0.29, fy: 0.06, ch: ".", tier: "dust" },
  { fx: 0.37, fy: 0.21, ch: "'", tier: "dust" },
  { fx: 0.45, fy: 0.11, ch: ".", tier: "dust", glitch: { kind: "cross", ms: 530, len: 21, at: [17] } },
  { fx: 0.56, fy: 0.09, ch: "'", tier: "dust" },
  { fx: 0.64, fy: 0.19, ch: ".", tier: "dust" },
  { fx: 0.89, fy: 0.11, ch: ".", tier: "dust" },
  { fx: 0.96, fy: 0.25, ch: "'", tier: "dust" },
  { fx: 0.05, fy: 0.48, ch: ".", tier: "dust" },
  { fx: 0.49, fy: 0.52, ch: ".", tier: "dust", glitch: { kind: "vanish", ms: 610, len: 17, at: [11, 12] } },
  { fx: 0.92, fy: 0.54, ch: ".", tier: "dust" },
  { fx: 0.41, fy: 0.87, ch: ".", tier: "dust" },
  // Core viewport mid-stars (11)
  { fx: 0.06, fy: 0.06, ch: "·", tier: "mid" },
  { fx: 0.18, fy: 0.13, ch: "+", tier: "mid", period: 5200, lo: 0.36, hi: 0.84 },
  { fx: 0.31, fy: 0.26, ch: "·", tier: "mid", glitch: { kind: "cross", ms: 430, len: 23, at: [19] } },
  { fx: 0.48, fy: 0.07, ch: "+", tier: "mid", period: 4600, lo: 0.34, hi: 0.82 },
  { fx: 0.61, fy: 0.16, ch: "·", tier: "mid" },
  { fx: 0.93, fy: 0.34, ch: "·", tier: "mid", glitch: { kind: "ember", ms: 590, len: 19, at: [15] } },
  { fx: 0.11, fy: 0.39, ch: "+", tier: "mid", period: 6100, lo: 0.32, hi: 0.78 },
  { fx: 0.58, fy: 0.61, ch: "+", tier: "mid", period: 4950, lo: 0.36, hi: 0.82 },
  { fx: 0.78, fy: 0.59, ch: "·", tier: "mid" },
  { fx: 0.27, fy: 0.83, ch: "+", tier: "mid", period: 5400, lo: 0.34, hi: 0.80 },
  { fx: 0.16, fy: 0.62, ch: "·", tier: "mid", glitch: { kind: "vanish", ms: 510, len: 21, at: [16] } },
  // Core viewport subtle hero stars (10)
  { fx: 0.09, fy: 0.19, ch: "*", tier: "cool", period: 3700, lo: 0.32, hi: 0.92 },
  { fx: 0.25, fy: 0.09, ch: "*", tier: "warm", period: 3150, lo: 0.30, hi: 0.90 },
  { fx: 0.42, fy: 0.16, ch: "*", tier: "cool", period: 4350, lo: 0.28, hi: 0.88 },
  { fx: 0.68, fy: 0.08, ch: "*", tier: "warm", glitch: { kind: "ember", ms: 460, len: 23, at: [18, 19] } },
  { fx: 0.91, fy: 0.23, ch: "*", tier: "cool", period: 4100, lo: 0.30, hi: 0.90 },
  { fx: 0.04, fy: 0.64, ch: "*", tier: "warm", period: 4700, lo: 0.28, hi: 0.86 },
  { fx: 0.38, fy: 0.67, ch: "*", tier: "cool", period: 3550, lo: 0.32, hi: 0.90 },
  { fx: 0.72, fy: 0.57, ch: "*", tier: "warm", period: 2950, lo: 0.34, hi: 0.92 },
  { fx: 0.19, fy: 0.89, ch: "*", tier: "cool", period: 4450, lo: 0.28, hi: 0.88 },
  { fx: 0.51, fy: 0.28, ch: "*", tier: "warm", glitch: { kind: "cross", ms: 640, len: 17, at: [13] } },
  // Subtle diagonal galactic micro-dust band across the quiet upper-left to lower-right expanse (12)
  { fx: 0.02, fy: 0.21, ch: ".", tier: "dust" },
  { fx: 0.12, fy: 0.29, ch: "·", tier: "dust" },
  { fx: 0.22, fy: 0.34, ch: ".", tier: "dust" },
  { fx: 0.33, fy: 0.42, ch: "'", tier: "dust" },
  { fx: 0.44, fy: 0.46, ch: ".", tier: "dust" },
  { fx: 0.54, fy: 0.54, ch: "·", tier: "dust" },
  { fx: 0.65, fy: 0.63, ch: ".", tier: "dust" },
  { fx: 0.74, fy: 0.71, ch: "'", tier: "dust" },
  { fx: 0.83, fy: 0.76, ch: "·", tier: "dust" },
  { fx: 0.91, fy: 0.84, ch: ".", tier: "dust" },
  { fx: 0.62, fy: 0.36, ch: ".", tier: "dust" },
  { fx: 0.79, fy: 0.45, ch: "·", tier: "dust" },
  // Expanded outer deep-sky margins (`-600..vpW+600`, `-450..vpH+450`) (22)
  // Far-west sky (panning left)
  { fx: 0, ox: -540, fy: 0.18, ch: ".", tier: "dust" },
  { fx: 0, ox: -440, fy: 0.56, ch: "+", tier: "mid", period: 5600, lo: 0.32, hi: 0.80 },
  { fx: 0, ox: -360, fy: 0.12, ch: "*", tier: "cool", period: 4050, lo: 0.30, hi: 0.88 },
  { fx: 0, ox: -290, fy: 0.82, ch: "'", tier: "dust" },
  { fx: 0, ox: -180, fy: 0.64, ch: "·", tier: "mid" },
  { fx: 0, ox: -120, fy: 0.24, ch: "*", tier: "warm", period: 3650, lo: 0.30, hi: 0.88 },
  // Far-east sky (panning right)
  { fx: 1, ox: 120, fy: 0.14, ch: "·", tier: "mid" },
  { fx: 1, ox: 210, fy: 0.42, ch: "*", tier: "warm", period: 3900, lo: 0.30, hi: 0.90 },
  { fx: 1, ox: 330, fy: 0.19, ch: ".", tier: "dust" },
  { fx: 1, ox: 420, fy: 0.68, ch: "+", tier: "mid", period: 5100, lo: 0.34, hi: 0.82 },
  { fx: 1, ox: 520, fy: 0.31, ch: "*", tier: "cool", period: 4500, lo: 0.28, hi: 0.88 },
  { fx: 1, ox: 270, fy: 0.86, ch: "'", tier: "dust" },
  // Far-north sky (panning up)
  { fx: 0.15, fy: 0, oy: -380, ch: ".", tier: "dust" },
  { fx: 0.34, fy: 0, oy: -250, ch: "*", tier: "cool", period: 4150, lo: 0.30, hi: 0.88 },
  { fx: 0.62, fy: 0, oy: -320, ch: "+", tier: "mid", period: 5300, lo: 0.34, hi: 0.80 },
  { fx: 0.84, fy: 0, oy: -180, ch: "'", tier: "dust" },
  { fx: 1, ox: 240, fy: 0, oy: -240, ch: "*", tier: "warm", period: 3750, lo: 0.30, hi: 0.88 },
  // Far-south sky (panning down)
  { fx: 0.14, fy: 1, oy: 190, ch: "·", tier: "mid" },
  { fx: 0.44, fy: 1, oy: 290, ch: "*", tier: "warm", period: 3500, lo: 0.30, hi: 0.90 },
  { fx: 0.76, fy: 1, oy: 220, ch: ".", tier: "dust" },
  { fx: 0, ox: -260, fy: 1, oy: 260, ch: "+", tier: "mid", period: 5900, lo: 0.32, hi: 0.78 },
  { fx: 1, ox: 290, fy: 1, oy: 310, ch: "*", tier: "cool", period: 4300, lo: 0.28, hi: 0.86 },
];

// 6 multi-tone sculptural deep-space nebulae / spiral star-clusters.
const DISTANT_WISPS = [
  {
    id: "wisp-nw",
    fx: 0.05,
    fy: 0.09,
    ox: 0,
    oy: 0,
    period: 7400,
    tint: "teal",
    rows: [
      "    .  ·  '   ",
      "  ·  ~  ·  .  ",
      " .  ·  *  · ' ",
      "  '  .  ~  ·  ",
      "    ·  '  .   ",
    ],
  },
  {
    id: "wisp-ne",
    fx: 0.55,
    fy: 0.07,
    ox: 0,
    oy: 0,
    period: 8900,
    tint: "violet",
    rows: [
      "   .   '   .  ",
      " ·  . ~ · .  '",
      "  .  · * ·  . ",
      " '  . · ~  ·  ",
      "   '   .   ·  ",
    ],
  },
  {
    id: "wisp-se",
    fx: 0.52,
    fy: 0.84,
    ox: 0,
    oy: 0,
    period: 8100,
    tint: "cool",
    rows: [
      "  '  .  ·  . ",
      " .  ~  ·  '  ",
      "  ·  +  ~  . ",
      "   '  .  ·   ",
    ],
  },
  {
    id: "wisp-west",
    fx: 0,
    fy: 0.68,
    ox: -230,
    oy: 0,
    period: 9400,
    tint: "violet",
    rows: [
      "   ·  .  '  ",
      " .  ~ *  · '",
      "'  .  · ~ . ",
      "   '  ·  .  ",
    ],
  },
  {
    id: "wisp-far-ne",
    fx: 1,
    fy: 0,
    ox: 460,
    oy: -160,
    period: 10200,
    tint: "teal",
    rows: [
      "   ·  ~  .   ",
      " .  · * ·  ' ",
      "  '  ~  .  · ",
    ],
  },
  {
    id: "wisp-far-sw",
    fx: 0,
    fy: 1,
    ox: -420,
    oy: 210,
    period: 9100,
    tint: "cool",
    rows: [
      "  '  ·  .  ",
      " · ~ + ~ · ",
      "  .  ·  '  ",
    ],
  },
];

function buildSculptedWispRows(lines, tint, pal) {
  const coreCol = tint === "teal" ? pal.voidTealHi : tint === "violet" ? pal.voidRim : pal.starCool;
  const midCol = tint === "teal" ? pal.voidTeal : tint === "violet" ? pal.voidDeep : pal.wisp;
  return lines.map((line) => {
    const spans = [];
    for (const ch of line) {
      const col = ch === "*" || ch === "+" ? coreCol : ch === "~" ? midCol : pal.wisp;
      const last = spans[spans.length - 1];
      if (last && last.color === col) {
        last.text += ch;
      } else {
        spans.push({ text: ch, color: col });
      }
    }
    return spans;
  });
}

// --- Layer 0 (Unified World Space): Organic Deep-Space Starfield & Unstable "Wrong" Stars ---

function buildWrongStarFrames(ch, glitch) {
  const len = glitch.len || 19;
  const hitSet = new Set(Array.isArray(glitch.at) ? glitch.at : [len - 3]);
  const arr = [];
  for (let i = 0; i < len; i++) {
    if (!hitSet.has(i)) {
      arr.push(ch);
    } else if (glitch.kind === "vanish") {
      arr.push(" ");
    } else if (glitch.kind === "ember") {
      arr.push(i % 2 === 0 ? "×" : "*");
    } else {
      arr.push("×");
    }
  }
  return arr;
}

function hashTileInt(a, b, c) {
  let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0;
  h = ((h ^ (h >>> 13)) * 1274126177) | 0;
  return (h ^ (h >>> 16)) >>> 0;
}

// Fixed negative-space Void Pockets far outside home where NO stars exist —
// huge looming silhouettes carved out purely by the absence of starlight.
const OUTER_SILENCE_POCKETS = [
  { cx: -1160, cy: 920, rx: 320, ry: 210 },
  { cx: 2560, cy: 840, rx: 360, ry: 230 },
  { cx: -920, cy: -740, rx: 290, ry: 200 },
  { cx: 2080, cy: -880, rx: 340, ry: 210 },
];

function isInSilencePocket(wx, wy) {
  for (let i = 0; i < OUTER_SILENCE_POCKETS.length; i++) {
    const p = OUTER_SILENCE_POCKETS[i];
    const nx = (wx - p.cx) / p.rx;
    const ny = (wy - p.cy) / p.ry;
    if (nx * nx + ny * ny < 1.0) return true;
  }
  return false;
}

// Compute subtle tidal lensing streak when a background star sits near the Wandering Singularity
function computeTidalLens(wx, wy, singularity) {
  if (!singularity || typeof singularity.curX !== "number") return null;
  const dx = wx - singularity.curX;
  const dy = wy - singularity.curY;
  const dist = Math.hypot(dx, dy);
  if (dist < 44 || dist > 185) return null;
  // Tangential streak around the event horizon (gravitational Einstein-ring lensing!)
  const ang = Math.atan2(dy, dx) + Math.PI / 2;
  const a = ((ang % Math.PI) + Math.PI) % Math.PI;
  const ch = a < 0.39 || a >= 2.75 ? "—" : a < 1.18 ? "\\" : a < 1.96 ? "|" : "/";
  return { ch, close: dist < 110 };
}

export function renderDeepSpaceBackdrop(vpW, vpH, pal, fgX = 0, fgY = 0, z = 1.0, entropy = {}, singularity = null) {
  const els = [];
  const hasBlocked = Boolean(entropy?.hasBlocked);
  const fTiny = Math.max(3, TINY_FONT * z);
  const tinyLHNum = Math.max(4, 11 * z);
  const lhTiny = `${tinyLHNum.toFixed(2)}px`;
  const fSmall = Math.max(3, SMALL_FONT * z);
  const smallLHNum = Math.max(4, 13 * z);
  const lhSmall = `${smallLHNum.toFixed(2)}px`;

  // Wordless pure-ASCII distant star-clusters & multi-tone sculpted nebulae (anchored to fixed world coordinates)
  for (let wIdx = 0; wIdx < DISTANT_WISPS.length; wIdx++) {
    const wisp = DISTANT_WISPS[wIdx];
    const wx = SKY_REF_W * wisp.fx + (wisp.ox || 0);
    const wy = SKY_REF_H * wisp.fy + (wisp.oy || 0);
    const sx = wx * z + fgX;
    const sy = wy * z + fgY;
    if (sx < -120 || sx > vpW + 120 || sy < -80 || sy > vpH + 80) continue;
    const art = renderSculpture(`orrery-${wisp.id}-art`, buildSculptedWispRows(wisp.rows, wisp.tint, pal), {
      fontSize: fTiny,
      lineHeight: lhTiny,
      color: pal.wisp,
    });
    els.push(
      div()
        .id(`orrery-${wisp.id}`)
        .absolute()
        .left(sx)
        .top(sy)
        .bg(CLEAR)
        .loop("opacity", { from: 0.44, to: 0.84, period: wisp.period, easing: "ease-in-out" })
        .child(art)
    );
  }

  // Multi-depth starfield in fixed world coordinates (never stretches on window resize!)
  const tierColor = (tier) => {
    if (tier === "warm") return pal.starWarm;
    if (tier === "cool") return pal.starCool;
    if (tier === "mid") return pal.starMid;
    return pal.starDust;
  };

  // Deduplicate STAR_CATALOG stars that coincide with visible zoom constellation vertices below z = 0.82
  const chartVertexKeys = z < 0.82 ? getActiveConstellationVertexKeys(z) : null;

  for (let i = 0; i < STAR_CATALOG.length; i++) {
    const st = STAR_CATALOG[i];
    const wx = SKY_REF_W * st.fx + (st.ox || 0);
    const wy = SKY_REF_H * st.fy + (st.oy || 0);
    if (chartVertexKeys && chartVertexKeys.has(`${Math.round(wx)},${Math.round(wy)}`)) {
      continue;
    }
    const x = wx * z + fgX;
    const y = wy * z + fgY;
    if (x < -20 || x > vpW + 20 || y < -20 || y > vpH + 20) continue;
    const isHero = st.tier === "warm" || st.tier === "cool";
    const isDust = st.tier === "dust";
    const starF = isHero ? fSmall : isDust ? fTiny : fSmall;
    const starLH = isHero ? lhSmall : isDust ? lhTiny : lhSmall;
    const starLHNum = isHero ? smallLHNum : isDust ? tinyLHNum : smallLHNum;
    const halfW = starF * 0.3;
    const halfH = starLHNum * 0.5;
    const lens = computeTidalLens(wx, wy, singularity);

    if (st.glitch && !lens) {
      const glitchColor =
        st.glitch.kind === "ember"
          ? hasBlocked
            ? pal.voidDreadHi
            : pal.voidEmberHi
          : st.glitch.kind === "cross"
            ? hasBlocked
              ? pal.voidDread
              : pal.voidRim
            : tierColor(st.tier);
      const glitchMs = hasBlocked ? Math.max(240, Math.round(st.glitch.ms * 0.78)) : st.glitch.ms;
      const frames = buildWrongStarFrames(st.ch, st.glitch);
      els.push(
        div()
          .id(`orrery-star-${i}`)
          .absolute()
          .left(x - halfW)
          .top(y - halfH)
          .font_family(MONO)
          .text_size(starF)
          .line_height(starLH)
          .text_color(glitchColor)
          .bg(CLEAR)
          .whitespace_nowrap()
          .frames(frames, glitchMs)
      );
      continue;
    }

    const starGlyph = lens ? lens.ch : st.ch;
    const starColor = lens
      ? lens.close
        ? hasBlocked
          ? pal.voidDread
          : pal.voidEmber
        : pal.voidRim
      : tierColor(st.tier);

    let node = div()
      .id(`orrery-star-${i}`)
      .absolute()
      .left(x - halfW)
      .top(y - halfH)
      .font_family(MONO)
      .text_size(starF)
      .line_height(starLH)
      .text_color(starColor)
      .bg(CLEAR);

    if (st.period) {
      node = node.loop("opacity", {
        from: st.lo,
        to: st.hi,
        period: st.period,
        easing: "ease-in-out",
      });
    }

    els.push(node.child(starGlyph));
  }

  // Multi-LOD tiled outer-space starfield covering ultrawide monitors & the entire cosmic world evenly
  if (z < 0.99 || vpW > SKY_REF_W - 80 || vpH > SKY_REF_H - 80 || Math.abs(fgX) > 120 || Math.abs(fgY) > 120) {
    const invZ = 1 / Math.max(0.25, z);
    const wLeft = -fgX * invZ;
    const wTop = -fgY * invZ;
    const wRight = (vpW - fgX) * invZ;
    const wBottom = (vpH - fgY) * invZ;
    const outerGlyphs = [".", "·", "'", "+", "*"];
    const farOuterGlyphs = [".", "·", "°", "·", "×"];
    const outerTiers = ["dust", "mid", "mid", "cool", "warm"];
    const homeCx = SKY_REF_W * 0.5;
    const homeCy = SKY_REF_H * 0.5;
    const emitTileStars = (tileSize, perTile, lodTag, minGlyphIdx = 0) => {
      const tx0 = Math.floor(wLeft / tileSize);
      const tx1 = Math.floor(wRight / tileSize);
      const ty0 = Math.floor(wTop / tileSize);
      const ty1 = Math.floor(wBottom / tileSize);
      for (let ty = ty0; ty <= ty1; ty++) {
        for (let tx = tx0; tx <= tx1; tx++) {
          for (let k = 0; k < perTile; k++) {
            const h1 = hashTileInt(tx * 17 + lodTag, ty * 31 + lodTag, k * 7 + 1);
            const h2 = hashTileInt(tx * 23 + lodTag, ty * 19 + lodTag, k * 7 + 2);
            const wx = tx * tileSize + (h1 % tileSize);
            const wy = ty * tileSize + (h2 % tileSize);
            // Skip home region already populated by handcrafted STAR_CATALOG
            if (wx >= -180 && wx <= SKY_REF_W + 180 && wy >= -160 && wy <= SKY_REF_H + 160) continue;
            // Carve eerie negative-space Void Silence Pockets in the Outer Dark
            if (isInSilencePocket(wx, wy)) continue;
            // Gently thin star density far out in the Outer Dark (> 1550 units from home)
            const distFromHome = Math.hypot(wx - homeCx, wy - homeCy);
            const inOuterDark = distFromHome > 1550;
            if (inOuterDark && (h2 & 3) === 0) continue;

            const sx = wx * z + fgX;
            const sy = wy * z + fgY;
            if (sx < -16 || sx > vpW + 16 || sy < -16 || sy > vpH + 16) continue;
            const gi = minGlyphIdx + ((h1 >>> 8) % (outerGlyphs.length - minGlyphIdx));
            const tier = outerTiers[gi];
            const isDust = tier === "dust";
            const lens = computeTidalLens(wx, wy, singularity);
            const glyph = lens
              ? lens.ch
              : inOuterDark && (h1 & 7) === 0
                ? farOuterGlyphs[gi]
                : outerGlyphs[gi];
            const color = lens
              ? lens.close
                ? pal.voidEmber
                : pal.voidRim
              : inOuterDark && (h1 & 7) === 0
                ? pal.voidRim
                : tierColor(tier);
            const sF = isDust ? fTiny : fSmall;
            const sLH = isDust ? lhTiny : lhSmall;
            const sLHNum = isDust ? tinyLHNum : smallLHNum;
            let oStar = div()
              .id(`orrery-ostar-${lodTag}-${tx}-${ty}-${k}`)
              .absolute()
              .left(sx - sF * 0.3)
              .top(sy - sLHNum * 0.5)
              .font_family(MONO)
              .text_size(sF)
              .line_height(sLH)
              .text_color(color)
              .bg(CLEAR);
            // Gentle twinkle on ~15% of hero outer stars so deep exploration never feels frozen
            if ((tier === "warm" || tier === "cool") && (h2 % 6) === 0 && !lens) {
              oStar = oStar.loop("opacity", {
                from: 0.34,
                to: 0.90,
                period: 3600 + (h1 % 2200),
                easing: "ease-in-out",
              });
            }
            els.push(oStar.child(glyph));
          }
        }
      }
    };

    // LOD 0: Always visible across 100% of viewport even at 30% zoom (~90–140 evenly spread stars)
    emitTileStars(720, 2, 1, 1);
    // LOD 1: Additional fine dust & mid stars when zoomed closer (`z >= 0.58`)
    if (z >= 0.58) {
      emitTileStars(380, 1, 2, 0);
    }

    // Distant procedural star-clusters across outer 1600x1600 cosmic sectors so deep exploration feels rich
    const WISP_TILE = 1600;
    const wispPatterns = [
      ["  . · ' ", " ·  *  .", "  ' · . "],
      ["  .   '  ", "· . * . ·", "  '   .  "],
      [" '  .  ·", ".  ·  ' ", "  ·  .  "],
      ["  . ~  · ", "·  (o)  '", " ·  ~ .  "],
      ["   · .  ", " '  +  .", "  .  ' ·", "    ·   "],
      [" ·  .  ' ", "~ · * · ~", "'  .  ·  "],
    ];
    const wtx0 = Math.floor(wLeft / WISP_TILE);
    const wtx1 = Math.floor(wRight / WISP_TILE);
    const wty0 = Math.floor(wTop / WISP_TILE);
    const wty1 = Math.floor(wBottom / WISP_TILE);
    for (let ty = wty0; ty <= wty1; ty++) {
      for (let tx = wtx0; tx <= wtx1; tx++) {
        const h1 = hashTileInt(tx * 41 + 7, ty * 53 + 11, 9);
        const h2 = hashTileInt(tx * 29 + 3, ty * 47 + 13, 17);
        const wx = tx * WISP_TILE + 180 + (h1 % (WISP_TILE - 360));
        const wy = ty * WISP_TILE + 180 + (h2 % (WISP_TILE - 360));
        if (wx >= -220 && wx <= SKY_REF_W + 220 && wy >= -200 && wy <= SKY_REF_H + 200) continue;
        if (isInSilencePocket(wx, wy)) continue;
        const sx = wx * z + fgX;
        const sy = wy * z + fgY;
        if (sx < -120 || sx > vpW + 120 || sy < -80 || sy > vpH + 80) continue;
        const rows = wispPatterns[h1 % wispPatterns.length];
        const tint = h2 % 3 === 0 ? "teal" : h2 % 3 === 1 ? "violet" : "cool";
        const art = renderSculpture(`orrery-owisp-${tx}-${ty}-art`, buildSculptedWispRows(rows, tint, pal), {
          fontSize: fTiny,
          lineHeight: lhTiny,
          color: pal.wisp,
        });
        els.push(
          div()
            .id(`orrery-owisp-${tx}-${ty}`)
            .absolute()
            .left(sx)
            .top(sy)
            .bg(CLEAR)
            .loop("opacity", { from: 0.40, to: 0.76, period: 7800 + (h1 % 3600), easing: "ease-in-out" })
            .child(art)
        );
      }
    }
  }

  return els;
}

// --- Layer 0.5: Zoom-Revealed Celestial Star Signs (12 Wide-Span Pure-ASCII Constellations) ---
// Zero crosshairs, zero degree labels, zero center clutter.
// 6 mid-outer mythological Star Signs emerge gently below 82% zoom; 6 deep-outer signs
// emerge below 66% zoom across the wider Outer Dark. Supports branched & closed graph edges,
// subtle outer anchor stars (`*` `+` `✦`), and Singularity proximity warping.
const CONSTELLATION_SIGNS = [
  // === Mid-Outer Ring (reveal < 0.82) — completely surrounds home without crowding center ===
  {
    // 1. The Great Serpent (Far-West winding coil + forked fangs)
    id: "serpent",
    colorKey: "starCool",
    maxZoom: 0.82,
    pts: [
      [-580, 120], // 0 fang L
      [-540, 180], // 1 head (real STAR_CATALOG)
      [-610, 220], // 2 fang R
      [-360, 120], // 3 neck (real STAR_CATALOG)
      [-120, 240], // 4 upper coil (real STAR_CATALOG)
      [-230, 440], // 5 mid coil
      [-180, 640], // 6 lower bend (real STAR_CATALOG)
      [-440, 560], // 7 outer coil (real STAR_CATALOG)
      [-290, 820], // 8 tail (real STAR_CATALOG)
    ],
    edges: [
      [0, 1],
      [2, 1],
      [1, 3],
      [3, 4],
      [4, 5],
      [5, 6],
      [6, 7],
      [7, 8],
    ],
    heroVerts: [1, 4, 7],
  },
  {
    // 2. The Sunken Crown (Far-North 5-spired jagged diadem)
    id: "crown",
    colorKey: "starWarm",
    maxZoom: 0.82,
    pts: [
      [240, -380], // 0 left peak (real STAR_CATALOG)
      [390, -210], // 1 left valley
      [544, -250], // 2 inner peak L (real STAR_CATALOG)
      [760, -430], // 3 apex spire
      [992, -320], // 4 inner peak R (real STAR_CATALOG)
      [1170, -200], // 5 right valley
      [1344, -180], // 6 right horn (real STAR_CATALOG)
      [1520, -340], // 7 outer right peak
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 6],
      [6, 7],
      [1, 5],
    ],
    heroVerts: [0, 3, 7],
  },
  {
    // 3. The Broken Hourglass (Far-East crossed double-triangle)
    id: "hourglass",
    colorKey: "starCool",
    maxZoom: 0.82,
    pts: [
      [1720, 140], // 0 top-left (real STAR_CATALOG)
      [2120, 160], // 1 top-right
      [1910, 410], // 2 pinched waist
      [1760, 740], // 3 bottom-left
      [2080, 760], // 4 bottom-right
      [1870, 860], // 5 fallen grain (real STAR_CATALOG)
    ],
    edges: [
      [0, 1],
      [0, 2],
      [1, 2],
      [2, 3],
      [2, 4],
      [3, 4],
      [3, 5],
      [4, 5],
    ],
    heroVerts: [0, 2, 4],
  },
  {
    // 4. The Deep Vessel (Far-South curved hull & tall broken mast)
    id: "vessel",
    colorKey: "starMid",
    maxZoom: 0.82,
    pts: [
      [-260, 1260], // 0 prow (real STAR_CATALOG)
      [224, 1190], // 1 foredeck (real STAR_CATALOG)
      [704, 1290], // 2 keel mid (real STAR_CATALOG)
      [1216, 1220], // 3 stern deck (real STAR_CATALOG)
      [1640, 1340], // 4 stern wake
      [680, 1040], // 5 masthead
      [960, 1110], // 6 yardarm
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [2, 5],
      [5, 6],
      [6, 3],
    ],
    heroVerts: [0, 2, 5],
  },
  {
    // 5. The Pale Rib (High upper-rim graceful arc — keeps center completely clear)
    id: "rib",
    colorKey: "ringDim",
    maxZoom: 0.82,
    pts: [
      [144, 190],
      [400, 90],
      [672, 160],
      [1088, 80],
      [1456, 230],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
    ],
    heroVerts: [1, 3],
  },
  {
    // 6. The Watchful Loom (SW diamond-eye constellation with outstretched wings)
    id: "loom",
    colorKey: "voidRim",
    maxZoom: 0.82,
    pts: [
      [-940, 960], // 0 left wingtip
      [-690, 920], // 1 left lid
      [-510, 820], // 2 upper lid
      [-330, 920], // 3 right lid
      [-510, 1030], // 4 lower lid
      [-510, 925], // 5 pupil star
      [-120, 980], // 6 right wingtip
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 1],
      [3, 6],
    ],
    heroVerts: [2, 5],
  },

  // === Deep Outer Dark Ring (reveal < 0.66) — rewards zooming wide into the Outer Dark ===
  {
    // 7. The Abyssal Leviathan (Deep NW colossal coiled spine & open jaw)
    id: "leviathan-sign",
    colorKey: "voidRim",
    maxZoom: 0.66,
    pts: [
      [-1940, -180], // 0 upper jaw
      [-1720, -40], // 1 brow
      [-1920, 110], // 2 lower jaw
      [-1460, -160], // 3 crest
      [-1180, -340], // 4 arch 1
      [-860, -210], // 5 dip
      [-580, -420], // 6 arch 2
      [-260, -320], // 7 tail tip
    ],
    edges: [
      [0, 1],
      [2, 1],
      [1, 3],
      [3, 4],
      [4, 5],
      [5, 6],
      [6, 7],
    ],
    heroVerts: [1, 4, 6],
  },
  {
    // 8. The Fallen Spire (Deep NE inverted obelisk + twin orbiting anchor stars)
    id: "spire",
    colorKey: "starCool",
    maxZoom: 0.66,
    pts: [
      [1980, -960], // 0 crown left
      [2340, -960], // 1 crown right
      [2160, -800], // 2 inner core
      [2160, -390], // 3 needle tip
      [1820, -640], // 4 left ward star
      [2500, -640], // 5 right ward star
    ],
    edges: [
      [0, 1],
      [0, 2],
      [1, 2],
      [0, 3],
      [1, 3],
      [2, 3],
      [4, 2],
      [5, 2],
    ],
    heroVerts: [2, 3, 4, 5],
  },
  {
    // 9. The Hollow Lantern (Deep East suspended hexagonal cage & hanging flame star)
    id: "lantern-sign",
    colorKey: "starWarm",
    maxZoom: 0.66,
    pts: [
      [2680, 180], // 0 bail top
      [2510, 320], // 1 upper L
      [2850, 320], // 2 upper R
      [2510, 580], // 3 lower L
      [2850, 580], // 4 lower R
      [2680, 720], // 5 base finial
      [2680, 450], // 6 suspended flame
    ],
    edges: [
      [0, 1],
      [0, 2],
      [1, 3],
      [2, 4],
      [3, 5],
      [4, 5],
      [0, 6],
    ],
    heroVerts: [0, 6, 5],
  },
  {
    // 10. The Twin Chalice (Deep SE mirrored chalice bowl & stem)
    id: "chalice",
    colorKey: "starMid",
    maxZoom: 0.66,
    pts: [
      [1940, 1340], // 0 rim L
      [2380, 1340], // 1 rim R
      [2040, 1560], // 2 bowl L
      [2280, 1560], // 3 bowl R
      [2160, 1690], // 4 stem knot
      [2160, 1920], // 5 stem base
      [1970, 1980], // 6 foot L
      [2350, 1980], // 7 foot R
    ],
    edges: [
      [0, 2],
      [1, 3],
      [2, 3],
      [2, 4],
      [3, 4],
      [4, 5],
      [5, 6],
      [5, 7],
      [6, 7],
    ],
    heroVerts: [0, 1, 4],
  },
  {
    // 11. The Pale Moth (Deep South wide outstretched diamond wings)
    id: "moth",
    colorKey: "starCool",
    maxZoom: 0.66,
    pts: [
      [780, 1560], // 0 thorax top
      [780, 1920], // 1 thorax bottom
      [340, 1520], // 2 left forewing
      [460, 1860], // 3 left hindwing
      [1220, 1520], // 4 right forewing
      [1100, 1860], // 5 right hindwing
      [690, 1440], // 6 antenna L
      [870, 1440], // 7 antenna R
    ],
    edges: [
      [0, 1],
      [0, 6],
      [0, 7],
      [0, 2],
      [2, 3],
      [3, 1],
      [0, 4],
      [4, 5],
      [5, 1],
    ],
    heroVerts: [0, 2, 4],
  },
  {
    // 12. The Unbound Key (Deep West ring-bow & notched shaft)
    id: "key",
    colorKey: "starWarm",
    maxZoom: 0.66,
    pts: [
      [-1560, 420], // 0 bow top
      [-1720, 560], // 1 bow L
      [-1560, 700], // 2 bow bottom
      [-1400, 560], // 3 bow R (shaft join)
      [-940, 560], // 4 shaft end
      [-1120, 560], // 5 tooth 1 base
      [-1120, 680], // 6 tooth 1 tip
      [-940, 710], // 7 tooth 2 tip
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
      [3, 4],
      [5, 6],
      [4, 7],
    ],
    heroVerts: [0, 3, 4],
  },
];

function getActiveConstellationVertexKeys(z) {
  const keys = new Set();
  for (const sign of CONSTELLATION_SIGNS) {
    if (z >= (sign.maxZoom || 0.82)) continue;
    for (const pt of sign.pts) {
      keys.add(`${Math.round(pt[0])},${Math.round(pt[1])}`);
    }
  }
  return keys;
}

function strokeGlyphForAngle(dx, dy) {
  const a = ((Math.atan2(dy, dx) % Math.PI) + Math.PI) % Math.PI;
  if (a < 0.36 || a >= 2.78) return "-";
  if (a < 1.21) return "\\";
  if (a < 1.93) return "|";
  return "/";
}

export function renderZoomStarChart(vpW, vpH, pal, fgX = 0, fgY = 0, z = 1.0, singularity = null) {
  if (z >= 0.82) return [];

  const fStroke = Math.max(5.5, 10.5 * z);
  const lhStrokeNum = Math.max(7, 13 * z);
  const lhStroke = `${lhStrokeNum.toFixed(2)}px`;
  const fVert = Math.max(6, 11.5 * z);
  const lhVertNum = Math.max(7.5, 14 * z);
  const lhVert = `${lhVertNum.toFixed(2)}px`;
  const strokeHalfW = fStroke * 0.3;
  const strokeHalfH = lhStrokeNum * 0.5;
  const bhX = singularity && typeof singularity.curX === "number" ? singularity.curX : null;
  const bhY = singularity && typeof singularity.curY === "number" ? singularity.curY : null;
  const els = [];

  for (let cIdx = 0; cIdx < CONSTELLATION_SIGNS.length; cIdx++) {
    const sign = CONSTELLATION_SIGNS[cIdx];
    const maxZ = sign.maxZoom || 0.82;
    if (z >= maxZ) continue;
    const span = maxZ > 0.72 ? 0.28 : 0.24;
    const reveal = Math.min(1, (maxZ - z) / span);
    const baseOp = maxZ > 0.72 ? 0.36 : 0.34;
    const op = Number((baseOp * reveal).toFixed(3));
    if (op < 0.03) continue;

    const baseCol = pal[sign.colorKey] || pal.starMid;
    const pts = sign.pts;
    const heroSet = new Set(sign.heroVerts || []);

    // Render constellation thread edges
    for (let eIdx = 0; eIdx < sign.edges.length; eIdx++) {
      const [ai, bi] = sign.edges[eIdx];
      const [axW, ayW] = pts[ai];
      const [bxW, byW] = pts[bi];
      const ax = axW * z + fgX;
      const ay = ayW * z + fgY;
      const bx = bxW * z + fgX;
      const by = byW * z + fgY;

      if (
        Math.max(ax, bx) < -24 ||
        Math.min(ax, bx) > vpW + 24 ||
        Math.max(ay, by) < -24 ||
        Math.min(ay, by) > vpH + 24
      ) {
        continue;
      }

      // Subtle living touch: if the Wandering Singularity nears this constellation edge, tint it void-ember!
      let edgeCol = baseCol;
      if (bhX !== null && bhY !== null) {
        const midDist = Math.hypot((axW + bxW) * 0.5 - bhX, (ayW + byW) * 0.5 - bhY);
        if (midDist < 260) {
          edgeCol = midDist < 155 ? pal.voidEmber : pal.voidRim;
        }
      }

      const worldDist = Math.hypot(bxW - axW, byW - ayW);
      const maxSteps = z < 0.45 ? 5 : 7;
      const steps = Math.max(3, Math.min(maxSteps, Math.floor(worldDist / 86)));
      const strokeCh = strokeGlyphForAngle(bx - ax, by - ay);

      for (let s = 1; s < steps; s++) {
        const t = s / steps;
        const px = ax + (bx - ax) * t;
        const py = ay + (by - ay) * t;
        if (px < -12 || px > vpW + 12 || py < -12 || py > vpH + 12) continue;
        els.push(
          div()
            .id(`orrery-const-${sign.id}-${eIdx}-${s}`)
            .absolute()
            .left(px - strokeHalfW)
            .top(py - strokeHalfH)
            .opacity(op)
            .font_family(MONO)
            .text_size(fStroke)
            .line_height(lhStroke)
            .text_color(edgeCol)
            .bg(CLEAR)
            .child(s % 2 === 0 ? "·" : strokeCh)
        );
      }
    }

    // Subtle anchor vertex stars so outer constellations clearly read as true Star Signs
    const vertOp = Number(Math.min(0.72, op * 1.85).toFixed(3));
    for (let vIdx = 0; vIdx < pts.length; vIdx++) {
      const [vxW, vyW] = pts[vIdx];
      const vx = vxW * z + fgX;
      const vy = vyW * z + fgY;
      if (vx < -14 || vx > vpW + 14 || vy < -14 || vy > vpH + 14) continue;
      const isHero = heroSet.has(vIdx);
      const vCh = isHero ? (cIdx % 2 === 0 ? "✦" : "*") : "+";
      const vFs = isHero ? fVert : fStroke;
      const vLhNum = isHero ? lhVertNum : lhStrokeNum;
      els.push(
        div()
          .id(`orrery-const-v-${sign.id}-${vIdx}`)
          .absolute()
          .left(vx - vFs * 0.3)
          .top(vy - vLhNum * 0.5)
          .opacity(vertOp)
          .font_family(MONO)
          .text_size(vFs)
          .line_height(isHero ? lhVert : lhStroke)
          .text_color(isHero ? pal.starWarm : baseCol)
          .bg(CLEAR)
          .child(vCh)
      );
    }
  }

  return els;
}
