// Orrery Cosmos — Layers 2–5 Workspace Objects (Planetoids, SSH Star-Systems, Orbiting Agents, Notes & World Window Cards).
import { div } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { CLEAR, measureSculpture, MONO, renderSculpture } from "../ascii.js";
import {
  CELL_H,
  CELL_W,
  cleanCallsign,
  cleanSpaceName,
  cleanTabChipLabel,
  FONT_SIZE,
  formatElapsedCompact,
  hashString,
  resolveTabAgentStatus,
  sanitizeId,
  SMALL_FONT,
  tabStatusDotColor,
  TINY_FONT,
  withAlpha,
} from "./palette.js";

// --- Layer 2: 10 Distinct Hand-Crafted 9-Line Sculpted Planetoids (100% Symmetric Monospace Grids) ---

function buildPlanetoidRows(variant, spId, pal) {
  const bg = pal.canvas;
  const sid = sanitizeId(spId);

  // Variant 0: The Ringed World (27 cols, center 13 — symmetrical sandstone rings + cerulean sphere)
  if (variant === 0) {
    return {
      cols: 27,
      rows: [
        [
          { text: "         ", color: pal.bodyHi },
          { text: ".---", color: pal.bodyHi, bg },
          { text: "---", color: pal.bodyMid, bg },
          { text: "-.", color: pal.bodyShade, bg },
          { text: "         ", color: pal.bodyShade },
        ],
        [
          { text: "      ", color: pal.bodyHi },
          { text: ".-' . ", color: pal.bodyHi, bg },
          { text: "  o  ", color: pal.bodyMid, bg },
          { text: " '-.", color: pal.bodyShade, bg },
          { text: "      ", color: pal.bodyShade },
        ],
        [
          { text: "     ", color: pal.bodyHi },
          { text: "/  o  ", color: pal.bodyHi, bg },
          { text: " .   . ", color: pal.bodyMid, bg },
          { text: "   \\", color: pal.bodyShade, bg },
          { text: "     ", color: pal.bodyShade },
        ],
        [
          { text: " ", color: pal.ringMid },
          { text: ".~-", color: pal.ringHi },
          { text: "|  .  ", color: pal.bodyHi, bg },
          { text: "  o   ", color: pal.bodyMid, bg },
          { text: " .    |", color: pal.bodyShade, bg },
          { text: "-~.", color: pal.ringDim },
          { text: " ", color: pal.ringDim },
        ],
        [
          { text: "(===", color: pal.ringHi, bg, bold: true },
          { text: "----.", color: pal.ringMid, bg },
          { text: "___", color: pal.ringHi, bg },
          {
            id: `orrery-p0-glint-${sid}`,
            frames: ["===", "=*=", "==="],
            framesMs: 1400,
            color: pal.ringHi,
            bg,
            bold: true,
          },
          { text: "___", color: pal.ringMid, bg },
          { text: ".----", color: pal.ringDim, bg },
          { text: "===)", color: pal.ringDim, bg },
        ],
        [
          { text: " ", color: pal.ringDim },
          { text: "'~-", color: pal.ringMid },
          { text: "|   . ", color: pal.bodyMid, bg },
          { text: "   o  ", color: pal.bodyShade, bg },
          { text: "  .   |", color: pal.bodyShade, bg },
          { text: "-~'", color: pal.ringDim },
          { text: " ", color: pal.ringDim },
        ],
        [
          { text: "     ", color: pal.bodyMid },
          { text: "\\   . ", color: pal.bodyMid, bg },
          { text: "    o   . /", color: pal.bodyShade, bg },
          { text: "     ", color: pal.bodyShade },
        ],
        [
          { text: "      ", color: pal.bodyMid },
          { text: "'-.  o", color: pal.bodyMid, bg },
          { text: "    . .-'", color: pal.bodyShade, bg },
          { text: "      ", color: pal.bodyShade },
        ],
        [
          { text: "         ", color: pal.bodyShade },
          { text: "'---", color: pal.bodyMid, bg },
          { text: "----'", color: pal.bodyShade, bg },
          { text: "         ", color: pal.bodyShade },
        ],
      ],
    };
  }

  // Variant 1: The Little-Prince World (23 cols, center 11 — B-612 asteroid + sage tree /\ + aligned lamp post)
  if (variant === 1) {
    return {
      cols: 23,
      rows: [
        [
          { text: "        ", color: pal.treeHi },
          { text: "/\\", color: pal.treeHi, bold: true },
          { text: "     ", color: pal.beacon },
          {
            id: `orrery-p1-beacon-${sid}`,
            frames: ["*", "+", "*", "·"],
            framesMs: 820,
            color: pal.beacon,
            bold: true,
          },
          { text: "       ", color: pal.beacon },
        ],
        [
          { text: "       ", color: pal.treeHi },
          { text: "/^^\\", color: pal.treeHi },
          { text: "    ", color: pal.trunk },
          { text: "|", color: pal.brassHi },
          { text: "       ", color: pal.trunk },
        ],
        [
          { text: "      ", color: pal.treeMid },
          { text: "/____\\", color: pal.treeMid },
          { text: "  ", color: pal.trunk },
          { text: "_|_", color: pal.brassMid },
          { text: "      ", color: pal.trunk },
        ],
        [
          { text: "    ", color: pal.rockHi },
          { text: ".-' ", color: pal.rockHi, bg },
          { text: "||", color: pal.trunk, bg },
          { text: " .----", color: pal.rockMid, bg },
          { text: "'-.", color: pal.rockShade, bg },
          { text: "    ", color: pal.rockShade },
        ],
        [
          { text: "   ", color: pal.rockHi },
          { text: "/  o  ", color: pal.rockHi, bg },
          { text: " .   . ", color: pal.rockMid, bg },
          { text: "   \\", color: pal.rockShade, bg },
          { text: "   ", color: pal.rockShade },
        ],
        [
          { text: "  ", color: pal.rockHi },
          { text: "|  .  ", color: pal.rockHi, bg },
          { text: " (o)  ", color: pal.rockMid, bg },
          { text: " .    |", color: pal.rockShade, bg },
          { text: "  ", color: pal.rockShade },
        ],
        [
          { text: "   ", color: pal.rockMid },
          { text: "\\   . ", color: pal.rockMid, bg },
          { text: "   .   o  /", color: pal.rockShade, bg },
          { text: "   ", color: pal.rockShade },
        ],
        [
          { text: "    ", color: pal.rockMid },
          { text: "'-.  o", color: pal.rockMid, bg },
          { text: "   .  .-'", color: pal.rockShade, bg },
          { text: "    ", color: pal.rockShade },
        ],
        [
          { text: "       ", color: pal.rockShade },
          { text: "'---", color: pal.rockMid, bg },
          { text: "----'", color: pal.rockShade, bg },
          { text: "       ", color: pal.rockShade },
        ],
      ],
    };
  }

  // Variant 2: The Observatory Moon (23 cols, center 11 — cratered lunar sphere + brass dome + radio dish Y)
  if (variant === 2) {
    return {
      cols: 23,
      rows: [
        [
          { text: "        ", color: pal.brassHi },
          { text: ".---.", color: pal.brassHi, bg },
          { text: "   ", color: pal.dish },
          {
            id: `orrery-p2-dish-${sid}`,
            frames: ["Y", "Y", "v", "Y", "y", "Y"],
            framesMs: 1350,
            color: pal.dish,
            bold: true,
          },
          {
            id: `orrery-p2-sig-${sid}`,
            frames: ["'", "*", "'", " "],
            framesMs: 700,
            color: pal.dish,
          },
          { text: "     ", color: pal.dish },
        ],
        [
          { text: "       ", color: pal.brassHi },
          { text: "/  ", color: pal.brassHi, bg },
          {
            id: `orrery-p2-lamp-${sid}`,
            frames: ["*", "o", "*"],
            framesMs: 1120,
            color: pal.beacon,
            bg,
            bold: true,
          },
          { text: "  \\", color: pal.brassMid, bg },
          { text: "  ", color: pal.dish },
          { text: "|", color: pal.dish },
          { text: "      ", color: pal.dish },
        ],
        [
          { text: "     ", color: pal.brassMid },
          { text: "_[_______]_", color: pal.brassMid, bg },
          { text: "|", color: pal.dish },
          { text: "      ", color: pal.dish },
        ],
        [
          { text: "    ", color: pal.lunarHi },
          { text: ".-' . ", color: pal.lunarHi, bg },
          { text: "  o  ", color: pal.lunarMid, bg },
          { text: " '-.", color: pal.lunarShade, bg },
          { text: "    ", color: pal.lunarShade },
        ],
        [
          { text: "   ", color: pal.lunarHi },
          { text: "/ (o) ", color: pal.lunarHi, bg },
          { text: " .   . ", color: pal.lunarMid, bg },
          { text: "   \\", color: pal.lunarShade, bg },
          { text: "   ", color: pal.lunarShade },
        ],
        [
          { text: "  ", color: pal.lunarHi },
          { text: "|  .  ", color: pal.lunarHi, bg },
          { text: "  .   o", color: pal.lunarMid, bg },
          { text: "  .  |", color: pal.lunarShade, bg },
          { text: "  ", color: pal.lunarShade },
        ],
        [
          { text: "   ", color: pal.lunarMid },
          { text: "\\   o ", color: pal.lunarMid, bg },
          { text: "  ( )  .  /", color: pal.lunarShade, bg },
          { text: "   ", color: pal.lunarShade },
        ],
        [
          { text: "    ", color: pal.lunarMid },
          { text: "'-.  .", color: pal.lunarMid, bg },
          { text: "   o  .-'", color: pal.lunarShade, bg },
          { text: "    ", color: pal.lunarShade },
        ],
        [
          { text: "       ", color: pal.lunarShade },
          { text: "'---", color: pal.lunarMid, bg },
          { text: "----'", color: pal.lunarShade, bg },
          { text: "       ", color: pal.lunarShade },
        ],
      ],
    };
  }

  // Variant 3: The Crystal Bastion (23 cols, center 11 — faceted mineral asteroid + refracting sea-glass spire)
  if (variant === 3) {
    return {
      cols: 23,
      rows: [
        [
          { text: "           ", color: pal.spire },
          {
            id: `orrery-p3-spire-${sid}`,
            frames: ["◇", "◈", "✦", "◈"],
            framesMs: 1120,
            color: pal.spire,
            bold: true,
          },
          { text: "           ", color: pal.spire },
        ],
        [
          { text: "          ", color: pal.facetHi },
          { text: "/|", color: pal.facetHi },
          { text: "\\", color: pal.facetMid },
          { text: "          ", color: pal.facetMid },
        ],
        [
          { text: "         ", color: pal.facetHi },
          { text: "/ ", color: pal.facetHi },
          { text: "|", color: pal.crystalHi },
          { text: " \\", color: pal.facetMid },
          { text: "         ", color: pal.facetMid },
        ],
        [
          { text: "     ", color: pal.facetHi },
          { text: ".-'  ", color: pal.facetHi, bg },
          { text: "/|\\", color: pal.crystalHi, bg },
          { text: "  '-.", color: pal.facetMid, bg },
          { text: "     ", color: pal.facetMid },
        ],
        [
          { text: "    ", color: pal.facetHi },
          { text: "./  ", color: pal.facetHi, bg },
          {
            id: `orrery-p3-facet-${sid}`,
            frames: ["<>", "<>", "++", "<>"],
            framesMs: 1600,
            color: pal.crystalHi,
            bg,
            bold: true,
          },
          { text: " | ", color: pal.facetMid, bg },
          { text: "<>", color: pal.crystalMid, bg },
          { text: "  \\.", color: pal.facetShade, bg },
          { text: "    ", color: pal.facetShade },
        ],
        [
          { text: "   ", color: pal.facetHi },
          { text: "<   .  ", color: pal.facetHi, bg },
          { text: "/ \\  ", color: pal.facetMid, bg },
          { text: "<>", color: pal.crystalHi, bg, bold: true },
          { text: "  >", color: pal.facetShade, bg },
          { text: "   ", color: pal.facetShade },
        ],
        [
          { text: "    ", color: pal.facetMid },
          { text: "'\\  ", color: pal.facetMid, bg },
          { text: "<>", color: pal.crystalMid, bg },
          { text: "   .  ./'", color: pal.facetShade, bg },
          { text: "    ", color: pal.facetShade },
        ],
        [
          { text: "     ", color: pal.facetMid },
          { text: "'-.  ", color: pal.facetMid, bg },
          { text: "\\ /", color: pal.crystalMid, bg },
          { text: "  .-'", color: pal.facetShade, bg },
          { text: "     ", color: pal.facetShade },
        ],
        [
          { text: "        ", color: pal.facetShade },
          { text: "'--", color: pal.facetMid, bg },
          { text: "---'", color: pal.facetShade, bg },
          { text: "        ", color: pal.facetShade },
        ],
      ],
    };
  }

  // Variant 4: The Cracked Core (23 cols, center 11 — fractured basalt sphere split open around a breathing core)
  if (variant === 4) {
    return {
      cols: 23,
      rows: [
        [
          { text: "       ", color: pal.voidObeliskHi },
          { text: ".---", color: pal.voidObeliskHi, bg },
          { text: "---", color: pal.voidObeliskMid, bg },
          { text: "-.", color: pal.voidDeep, bg },
          { text: "       ", color: pal.voidDeep },
        ],
        [
          { text: "    ", color: pal.voidObeliskHi },
          { text: ".-' . ", color: pal.voidObeliskHi, bg },
          { text: "  /  ", color: pal.voidRim, bg },
          { text: " '-.", color: pal.voidObeliskMid, bg },
          { text: "    ", color: pal.voidObeliskMid },
        ],
        [
          { text: "   ", color: pal.voidObeliskHi },
          { text: "/  :  ", color: pal.voidObeliskHi, bg },
          { text: " /   . ", color: pal.voidObeliskMid, bg },
          { text: "   \\", color: pal.voidDeep, bg },
          { text: "   ", color: pal.voidDeep },
        ],
        [
          { text: "  ", color: pal.voidObeliskHi },
          { text: "|___.-", color: pal.voidObeliskHi, bg },
          { text: "' ", color: pal.voidEmber, bg },
          { text: "    '-.___|", color: pal.voidObeliskMid, bg },
          { text: "  ", color: pal.voidObeliskMid },
        ],
        [
          { text: "    ", color: pal.voidDeep },
          { text: "·  ", color: pal.voidRim },
          { text: "(_( ", color: pal.voidEmber },
          {
            id: `orrery-p4-core-${sid}`,
            frames: ["◇", "◈", "●", "◈"],
            framesMs: 1280,
            color: pal.voidEmberGlow,
            bold: true,
          },
          { text: " )_)", color: pal.voidEmber },
          { text: "  ·", color: pal.voidRim },
          { text: "    ", color: pal.voidDeep },
        ],
        [
          { text: "  ", color: pal.voidObeliskMid },
          { text: "|‾‾‾'-", color: pal.voidObeliskMid, bg },
          { text: ". ", color: pal.voidTeal, bg },
          { text: "    .-'‾‾‾|", color: pal.voidDeep, bg },
          { text: "  ", color: pal.voidDeep },
        ],
        [
          { text: "   ", color: pal.voidObeliskMid },
          { text: "\\   . ", color: pal.voidObeliskMid, bg },
          { text: "  \\   :   /", color: pal.voidDeep, bg },
          { text: "   ", color: pal.voidDeep },
        ],
        [
          { text: "    ", color: pal.voidObeliskMid },
          { text: "'-.   ", color: pal.voidObeliskMid, bg },
          { text: "  \\   .-'", color: pal.voidDeep, bg },
          { text: "    ", color: pal.voidDeep },
        ],
        [
          { text: "       ", color: pal.voidDeep },
          { text: "'---", color: pal.voidObeliskMid, bg },
          { text: "----'", color: pal.voidDeep, bg },
          { text: "       ", color: pal.voidDeep },
        ],
      ],
    };
  }

  // Variant 5: The Veiled Spire (23 cols, center 11 — oceanic monolith world wrapped in drifting mist bands)
  if (variant === 5) {
    return {
      cols: 23,
      rows: [
        [
          { text: "           ", color: pal.voidTealHi },
          {
            id: `orrery-p5-beacon-${sid}`,
            frames: ["·", "◇", "·", " "],
            framesMs: 1450,
            color: pal.voidTealHi,
            bold: true,
          },
          { text: "           ", color: pal.voidTealHi },
        ],
        [
          { text: "          ", color: pal.voidObeliskHi },
          { text: "/|\\", color: pal.voidObeliskHi },
          { text: "          ", color: pal.voidObeliskHi },
        ],
        [
          { text: "      ", color: pal.bodyHi },
          { text: ".-'  ", color: pal.bodyHi, bg },
          { text: "|", color: pal.voidObeliskHi, bg },
          { text: "  '-.", color: pal.bodyShade, bg },
          { text: "      ", color: pal.bodyShade },
        ],
        [
          { text: "    ", color: pal.bodyHi },
          { text: ".' ", color: pal.bodyHi, bg },
          {
            id: `orrery-p5-mist0-${sid}`,
            frames: ["~-~  . ~ ", " -~-  ~  ", "~  ~-~  ."],
            framesMs: 1700,
            color: pal.voidTeal,
            bg,
          },
          { text: " '.", color: pal.bodyShade, bg },
          { text: "    ", color: pal.bodyShade },
        ],
        [
          { text: "   ", color: pal.bodyHi },
          { text: "|  . ", color: pal.bodyHi, bg },
          { text: " ~==~  ", color: pal.bodyMid, bg },
          { text: " .  |", color: pal.bodyShade, bg },
          { text: "   ", color: pal.bodyShade },
        ],
        [
          { text: "    ", color: pal.bodyMid },
          { text: "'\\ ", color: pal.bodyMid, bg },
          {
            id: `orrery-p5-mist1-${sid}`,
            frames: [" ~  -~- .", ".  ~  -~-", "-~-  . ~ "],
            framesMs: 1950,
            color: pal.voidRim,
            bg,
          },
          { text: " /'", color: pal.bodyShade, bg },
          { text: "    ", color: pal.bodyShade },
        ],
        [
          { text: "     ", color: pal.bodyMid },
          { text: "\\  .  ", color: pal.bodyMid, bg },
          { text: "o   . /", color: pal.bodyShade, bg },
          { text: "     ", color: pal.bodyShade },
        ],
        [
          { text: "      ", color: pal.bodyMid },
          { text: "'-.  ", color: pal.bodyMid, bg },
          { text: ".  .-'", color: pal.bodyShade, bg },
          { text: "      ", color: pal.bodyShade },
        ],
        [
          { text: "        ", color: pal.bodyShade },
          { text: "'--", color: pal.bodyMid, bg },
          { text: "---'", color: pal.bodyShade, bg },
          { text: "        ", color: pal.bodyShade },
        ],
      ],
    };
  }

  // Variant 6: The Hollow Orrery (23 cols, center 11 — caged brass armillary rings orbiting a pulsing star-heart)
  if (variant === 6) {
    return {
      cols: 23,
      rows: [
        [
          { text: "        ", color: pal.brassHi },
          { text: ".─", color: pal.brassHi },
          { text: "===─.", color: pal.brassMid },
          { text: "        ", color: pal.brassMid },
        ],
        [
          { text: "     ", color: pal.brassHi },
          { text: ".-'  ", color: pal.brassHi, bg },
          { text: "/|\\ ", color: pal.ringDim, bg },
          { text: " '-.", color: pal.brassMid, bg },
          { text: "     ", color: pal.brassMid },
        ],
        [
          { text: "   ", color: pal.brassHi },
          { text: ".'  .-'", color: pal.brassHi, bg },
          { text: " | ", color: pal.ringMid, bg },
          { text: "'-.  '.", color: pal.brassMid, bg },
          { text: "   ", color: pal.brassMid },
        ],
        [
          { text: "  ", color: pal.brassHi },
          { text: "/  .'  ", color: pal.brassHi, bg },
          { text: ".─+─.", color: pal.ringHi, bg },
          { text: "  '.  \\", color: pal.brassMid, bg },
          { text: "  ", color: pal.brassMid },
        ],
        [
          { text: " ", color: pal.brassHi },
          { text: "(══(══(   ", color: pal.brassHi, bg, bold: true },
          {
            id: `orrery-p6-heart-${sid}`,
            frames: ["✦", "◉", "*", "◈"],
            framesMs: 1180,
            color: pal.beacon,
            bg,
            bold: true,
          },
          { text: "   )══)══)", color: pal.brassMid, bg },
          { text: " ", color: pal.brassMid },
        ],
        [
          { text: "  ", color: pal.brassMid },
          { text: "\\  '.  ", color: pal.brassMid, bg },
          { text: "'─+─'", color: pal.ringDim, bg },
          { text: "  .'  /", color: pal.ringDim, bg },
          { text: "  ", color: pal.ringDim },
        ],
        [
          { text: "   ", color: pal.brassMid },
          { text: "'.  '-.", color: pal.brassMid, bg },
          { text: " | ", color: pal.ringDim, bg },
          { text: ".-'  .'", color: pal.ringDim, bg },
          { text: "   ", color: pal.ringDim },
        ],
        [
          { text: "     ", color: pal.ringDim },
          { text: "'-.  ", color: pal.brassMid, bg },
          { text: "\\|/ ", color: pal.ringDim, bg },
          { text: " .-'", color: pal.ringDim, bg },
          { text: "     ", color: pal.ringDim },
        ],
        [
          { text: "        ", color: pal.ringDim },
          { text: "'─===─'", color: pal.ringDim },
          { text: "        ", color: pal.ringDim },
        ],
      ],
    };
  }

  // Variant 7: The Cinder Caldera (23 cols, center 11 — volcanic basalt moon with centered ember rift & rising ash)
  if (variant === 7) {
    return {
      cols: 23,
      rows: [
        [
          { text: "        ", color: pal.voidDeep },
          {
            id: `orrery-p7-ash-${sid}`,
            frames: ["·  '  .", " ' · . ", " .  · '", "· .  ' "],
            framesMs: 1320,
            color: pal.voidEmber,
          },
          { text: "        ", color: pal.voidDeep },
        ],
        [
          { text: "      ", color: pal.voidObeliskHi },
          { text: ".-' ", color: pal.voidObeliskHi, bg },
          { text: "\\_/", color: pal.voidEmberHi, bg },
          { text: " '-.", color: pal.voidObeliskMid, bg },
          { text: "      ", color: pal.voidObeliskMid },
        ],
        [
          { text: "    ", color: pal.voidObeliskHi },
          { text: ".' .  ", color: pal.voidObeliskHi, bg },
          {
            id: `orrery-p7-vent-${sid}`,
            frames: ["~*~", "=*=", "-+-", "~*~"],
            framesMs: 960,
            color: pal.voidEmberGlow,
            bg,
            bold: true,
          },
          { text: "  . '.", color: pal.voidObeliskMid, bg },
          { text: "    ", color: pal.voidObeliskMid },
        ],
        [
          { text: "   ", color: pal.voidObeliskHi },
          { text: "/  o  ", color: pal.voidObeliskHi, bg },
          { text: "/   \\", color: pal.voidEmber, bg },
          { text: "  .  \\", color: pal.voidDeep, bg },
          { text: "   ", color: pal.voidDeep },
        ],
        [
          { text: "  ", color: pal.voidObeliskHi },
          { text: "|  .  ", color: pal.voidObeliskHi, bg },
          { text: ":  ", color: pal.voidEmberHi, bg },
          { text: "*", color: pal.voidEmberGlow, bg, bold: true },
          { text: "  :", color: pal.voidEmberHi, bg },
          { text: "  o  |", color: pal.voidDeep, bg },
          { text: "  ", color: pal.voidDeep },
        ],
        [
          { text: "   ", color: pal.voidObeliskMid },
          { text: "\\  .  ", color: pal.voidObeliskMid, bg },
          { text: "\\___/", color: pal.voidEmber, bg },
          { text: "  .  /", color: pal.voidDeep, bg },
          { text: "   ", color: pal.voidDeep },
        ],
        [
          { text: "    ", color: pal.voidObeliskMid },
          { text: "'.  .  ", color: pal.voidObeliskMid, bg },
          { text: "o  .  .'", color: pal.voidDeep, bg },
          { text: "    ", color: pal.voidDeep },
        ],
        [
          { text: "      ", color: pal.voidObeliskMid },
          { text: "'-.  ", color: pal.voidObeliskMid, bg },
          { text: ".  .-'", color: pal.voidDeep, bg },
          { text: "      ", color: pal.voidDeep },
        ],
        [
          { text: "        ", color: pal.voidDeep },
          { text: "'-----'", color: pal.voidDeep, bg },
          { text: "        ", color: pal.voidDeep },
        ],
      ],
    };
  }

  // Variant 8: The Orbital Citadel (27 cols, center 13 — symmetrical deep-space ring-station with blinking nav lights)
  if (variant === 8) {
    return {
      cols: 27,
      rows: [
        [
          { text: "             ", color: pal.dish },
          {
            id: `orrery-p8-navt-${sid}`,
            frames: ["✦", "·", "+", "·"],
            framesMs: 1180,
            color: pal.dish,
            bold: true,
          },
          { text: "             ", color: pal.dish },
        ],
        [
          { text: "            ", color: pal.lunarHi },
          { text: "/|\\", color: pal.lunarHi },
          { text: "            ", color: pal.lunarHi },
        ],
        [
          { text: "       ", color: pal.lunarMid },
          { text: ".───", color: pal.lunarHi, bg },
          { text: "[===]", color: pal.brassHi, bg },
          { text: "───.", color: pal.lunarMid, bg },
          { text: "       ", color: pal.lunarMid },
        ],
        [
          { text: "    ", color: pal.lunarHi },
          { text: ".-'  /   ", color: pal.lunarHi, bg },
          { text: "|", color: pal.dish, bg },
          { text: "   \\  '-.", color: pal.lunarShade, bg },
          { text: "    ", color: pal.lunarShade },
        ],
        [
          { text: " ", color: pal.brassMid },
          { text: "<══[════(  ", color: pal.lunarHi, bg, bold: true },
          {
            id: `orrery-p8-core-${sid}`,
            frames: ["═◈═", "─✦─", "═◈═", "═◇═"],
            framesMs: 1320,
            color: pal.beacon,
            bg,
            bold: true,
          },
          { text: "  )════]══>", color: pal.lunarMid, bg },
          { text: " ", color: pal.brassMid },
        ],
        [
          { text: "    ", color: pal.lunarMid },
          { text: "'-.  \\   ", color: pal.lunarMid, bg },
          { text: "|", color: pal.dish, bg },
          { text: "   /  .-'", color: pal.lunarShade, bg },
          { text: "    ", color: pal.lunarShade },
        ],
        [
          { text: "       ", color: pal.lunarShade },
          { text: "'───", color: pal.lunarMid, bg },
          { text: "[===]", color: pal.brassMid, bg },
          { text: "───'", color: pal.lunarShade, bg },
          { text: "       ", color: pal.lunarShade },
        ],
        [
          { text: "            ", color: pal.lunarShade },
          { text: "\\|/", color: pal.lunarShade },
          { text: "            ", color: pal.lunarShade },
        ],
        [
          { text: "             ", color: pal.dish },
          {
            id: `orrery-p8-navb-${sid}`,
            frames: ["·", "+", "·", "✦"],
            framesMs: 1180,
            color: pal.dish,
          },
          { text: "             ", color: pal.dish },
        ],
      ],
    };
  }

  // Variant 9: The Glacial Geyser (23 cols, center 11 — cryo-moon with animated crystalline starlight plumes)
  return {
    cols: 23,
    rows: [
      [
        { text: "        ", color: pal.crystalHi },
        {
          id: `orrery-p9-plume0-${sid}`,
          frames: ["·  ✦  ·", " . * . ", "·  +  ·", " ' · ' "],
          framesMs: 920,
          color: pal.crystalHi,
          bold: true,
        },
        { text: "        ", color: pal.crystalHi },
      ],
      [
        { text: "       ", color: pal.starCool },
        {
          id: `orrery-p9-plume1-${sid}`,
          frames: [".  \\|/  .", "·  :|:  ·", "'  \\|/  '", "   :|:   "],
          framesMs: 920,
          color: pal.starCool,
        },
        { text: "       ", color: pal.starCool },
      ],
      [
        { text: "     ", color: pal.lunarHi },
        { text: ".-'── ", color: pal.lunarHi, bg },
        { text: ":", color: pal.crystalHi, bg, bold: true },
        { text: " ──'-.", color: pal.bodyMid, bg },
        { text: "     ", color: pal.bodyMid },
      ],
      [
        { text: "   ", color: pal.lunarHi },
        { text: ".'  *  ", color: pal.lunarHi, bg },
        { text: "/ \\", color: pal.crystalMid, bg },
        { text: "  .  '.", color: pal.bodyMid, bg },
        { text: "   ", color: pal.bodyMid },
      ],
      [
        { text: "  ", color: pal.lunarHi },
        { text: "/  .  ", color: pal.lunarHi, bg },
        { text: ".~===~.", color: pal.crystalHi, bg },
        { text: "  *  \\", color: pal.bodyShade, bg },
        { text: "  ", color: pal.bodyShade },
      ],
      [
        { text: "  ", color: pal.bodyMid },
        { text: "\\  *  ", color: pal.bodyMid, bg },
        { text: "'~===~'", color: pal.crystalMid, bg },
        { text: "  .  /", color: pal.bodyShade, bg },
        { text: "  ", color: pal.bodyShade },
      ],
      [
        { text: "   ", color: pal.bodyMid },
        { text: "'.  .  ", color: pal.bodyMid, bg },
        { text: "\\ /", color: pal.bodyShade, bg },
        { text: "  .  .'", color: pal.bodyShade, bg },
        { text: "   ", color: pal.bodyShade },
      ],
      [
        { text: "     ", color: pal.bodyShade },
        { text: "'-.  ·", color: pal.bodyMid, bg },
        { text: " ·  .-'", color: pal.bodyShade, bg },
        { text: "     ", color: pal.bodyShade },
      ],
      [
        { text: "        ", color: pal.bodyShade },
        { text: "'-----'", color: pal.bodyShade, bg },
        { text: "        ", color: pal.bodyShade },
      ],
    ],
  };
}

// --- Responsive Celestial Planetoid Placement (Smooth Across All Resolutions & Aspect Ratios) ---

function computeRawPlanetSlots(n, vpW, vpH) {
  if (n === 0) return [];

  // Generous safe pads clear macOS traffic lights + SSH relay badges at top,
  // and orbital collars + bottom Command Dock / Spatial HUD at bottom.
  const topPad = 86;
  const bottomPad = 104;
  const usableH = Math.max(220, vpH - topPad - bottomPad);
  const aspect = vpW / Math.max(1, vpH);

  // Smooth continuous transition between landscape (constellation in open left zone beside right terminal)
  // and narrow/portrait (constellation centered horizontally) — ZERO jarring cliffs on resize!
  const widthT = Math.max(0, Math.min(1, (vpW - 880) / 260));
  const aspectT = Math.max(0, Math.min(1, (aspect - 0.95) / 0.25));
  const landscapeT = widthT * aspectT;
  // Bounded left-zone anchor so ultrawide 21:9/32:9 monitors keep the constellation taut & balanced
  const leftZoneCenterX = Math.min(340, Math.max(185, Math.round(vpW * 0.21)));
  const heroX = Math.round(vpW * 0.5 * (1 - landscapeT) + leftZoneCenterX * landscapeT);

  const clampRx = (x, desired) => Math.max(78, Math.min(desired, Math.max(78, x - 52)));
  const clampRy = (desired) => Math.max(58, Math.min(desired, Math.round(usableH * 0.24)));

  // 1 Space: heroically centered in left hemisphere on landscape, centered on narrow/portrait
  if (n === 1) {
    const rx = clampRx(heroX, Math.round(Math.min(176, vpW * 0.14 + 30)));
    const ry = clampRy(Math.round(Math.min(120, usableH * 0.23)));
    return [
      {
        x: heroX,
        y: Math.round(topPad + usableH * 0.47),
        orbitRx: rx,
        orbitRy: ry,
      },
    ];
  }

  // 2 Spaces: graceful vertical/diagonal pair guaranteed never to overlap collars or clip screen edges
  if (n === 2) {
    if (landscapeT >= 0.4) {
      const y0 = Math.round(topPad + usableH * 0.25);
      const y1 = Math.round(topPad + usableH * 0.75);
      const tightY = y1 - y0 < 230;
      const x0 = Math.max(175, heroX - (tightY ? 42 : 14));
      const x1 = Math.max(195, heroX + (tightY ? 72 : 20));
      const rx = clampRx(x0, Math.round(Math.min(140, vpW * 0.115)));
      const ry = Math.max(58, Math.min(92, Math.round((y1 - y0) * 0.28)));
      return [
        { x: x0, y: y0, orbitRx: rx, orbitRy: ry },
        { x: x1, y: y1, orbitRx: rx, orbitRy: ry },
      ];
    }
    // Narrow or portrait: side-by-side if wide enough, else stacked cleanly
    if (vpW >= 660) {
      const rx = Math.min(126, Math.round(vpW * 0.17));
      const ry = Math.min(88, Math.round(usableH * 0.18));
      return [
        { x: Math.round(vpW * 0.30), y: Math.round(topPad + usableH * 0.38), orbitRx: rx, orbitRy: ry },
        { x: Math.round(vpW * 0.70), y: Math.round(topPad + usableH * 0.56), orbitRx: rx, orbitRy: ry },
      ];
    }
    return [
      { x: Math.round(vpW * 0.5), y: Math.round(topPad + usableH * 0.26), orbitRx: 112, orbitRy: 74 },
      { x: Math.round(vpW * 0.5), y: Math.round(topPad + usableH * 0.74), orbitRx: 112, orbitRy: 74 },
    ];
  }

  // 3 Spaces: tall landscape = clean vertical crescent; short laptop (`usableH < 560`) = staggered triangle
  // so Planet 0 / Planet 2 NEVER clip off the top or bottom of a 1280×720 laptop!
  if (n === 3) {
    if (landscapeT >= 0.4) {
      if (usableH >= 580) {
        const span = Math.min(250, Math.round(usableH * 0.36));
        const midY = Math.round(topPad + usableH * 0.49);
        const rx = clampRx(Math.max(165, heroX - 24), 124);
        const ry = Math.max(58, Math.min(78, Math.round(span * 0.32)));
        return [
          { x: Math.max(175, heroX + 12), y: Math.round(midY - span), orbitRx: rx, orbitRy: ry },
          { x: Math.max(160, heroX - 28), y: midY, orbitRx: rx, orbitRy: ry },
          { x: Math.max(185, heroX + 24), y: Math.round(midY + span), orbitRx: rx, orbitRy: ry },
        ];
      }
      // Short laptop screen (e.g. 1280×720): staggered 2-left + 1-mid-right triangle stays 100% inside viewport!
      const rx = 110;
      const ry = 66;
      return [
        { x: Math.max(165, heroX - 30), y: Math.round(topPad + usableH * 0.24), orbitRx: rx, orbitRy: ry },
        { x: Math.max(175, heroX - 18), y: Math.round(topPad + usableH * 0.76), orbitRx: rx, orbitRy: ry },
        { x: Math.max(410, heroX + 215), y: Math.round(topPad + usableH * 0.50), orbitRx: rx, orbitRy: ry },
      ];
    }
    const stepX = Math.max(220, Math.min(310, Math.round(vpW * 0.28)));
    const cx = Math.round(vpW * 0.5);
    const rx = Math.min(114, Math.round(stepX * 0.44));
    const ry = Math.min(74, Math.round(usableH * 0.16));
    return [
      { x: Math.max(140, cx - stepX), y: Math.round(topPad + usableH * 0.28), orbitRx: rx, orbitRy: ry },
      { x: cx, y: Math.round(topPad + usableH * 0.66), orbitRx: rx, orbitRy: ry },
      { x: Math.min(vpW - 140, cx + stepX), y: Math.round(topPad + usableH * 0.28), orbitRx: rx, orbitRy: ry },
    ];
  }

  // 4+ Spaces: clean world-space staggered orbital grid with guaranteed clearance (`minDx >= 285, minDy >= 235`),
  // starting safely below `topPad` so Planet 0 NEVER clips on short screens!
  const stepX = Math.max(288, Math.min(360, Math.round(vpW * 0.21)));
  const stepY = Math.max(235, Math.min(290, Math.round(usableH * 0.38)));
  const rx = Math.round(Math.min(118, Math.max(92, vpW * 0.082)));
  const ry = Math.round(Math.min(72, Math.max(58, usableH * 0.115)));

  if (landscapeT < 0.4) {
    const cols = Math.max(2, Math.min(4, Math.floor((vpW - 80) / stepX) || 2));
    const startX = Math.max(160, Math.round(vpW * 0.5 - ((cols - 1) * stepX) / 2));
    const startY = Math.round(topPad + 95);
    const out = [];
    for (let i = 0; i < n; i++) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      out.push({
        x: Math.round(startX + col * stepX + (row % 2 === 1 ? 32 : 0)),
        y: Math.round(startY + row * stepY),
        orbitRx: rx,
        orbitRy: ry,
      });
    }
    return out;
  }

  const leftSlots = usableH >= 580 ? 3 : 2;
  const positions = [];
  if (leftSlots === 3) {
    const span = Math.min(245, Math.round(usableH * 0.35));
    const midY = Math.round(topPad + usableH * 0.49);
    positions.push(
      { x: Math.max(175, heroX + 8), y: Math.round(midY - span), orbitRx: rx, orbitRy: ry },
      { x: Math.max(160, heroX - 24), y: midY, orbitRx: rx, orbitRy: ry },
      { x: Math.max(185, heroX + 18), y: Math.round(midY + span), orbitRx: rx, orbitRy: ry }
    );
  } else {
    positions.push(
      { x: Math.max(170, heroX - 10), y: Math.round(topPad + usableH * 0.25), orbitRx: rx, orbitRy: ry },
      { x: Math.max(185, heroX + 14), y: Math.round(topPad + usableH * 0.75), orbitRx: rx, orbitRy: ry }
    );
  }

  const rest = n - leftSlots;
  const rightStartX = Math.round(Math.max(heroX + stepX, vpW * 0.46));
  const rightCols = Math.max(2, Math.min(4, Math.ceil(Math.sqrt(rest))));
  const rightStartY = Math.round(topPad + 96);
  for (let i = 0; i < rest; i++) {
    const col = i % rightCols;
    const row = Math.floor(i / rightCols);
    positions.push({
      x: Math.round(rightStartX + col * stepX + (row % 2 === 1 ? 36 : 0)),
      y: Math.round(rightStartY + row * stepY),
      orbitRx: Math.round(Math.min(112, rx)),
      orbitRy: Math.round(Math.min(68, ry)),
    });
  }

  return positions;
}

export function computePlanetPositions(spaceList, vpW, vpH, spacePosMap = null) {
  const n = spaceList.length;
  if (n === 0) return [];

  const applyCustom = (baseList) => {
    if (!spacePosMap || typeof spacePosMap !== "object") return baseList;
    return baseList.map((pos, i) => {
      const spId = spaceList[i]?.id;
      const custom = spId ? spacePosMap[spId] : null;
      if (custom && typeof custom.x === "number" && typeof custom.y === "number") {
        return { ...pos, x: custom.x, y: custom.y };
      }
      return pos;
    });
  };

  const hasRemote = spaceList.some((sp) => Boolean(sp && sp.machine));
  const slots = computeRawPlanetSlots(n, vpW, vpH);
  if (!hasRemote) return applyCustom(slots);

  // Group visually: local spaces stay in prime left hemisphere first, followed by
  // each remote machine's spaces clustered together so star-system connectors stay clean!
  const localIndices = [];
  const remoteByMachine = new Map();
  for (let i = 0; i < n; i++) {
    const m = spaceList[i]?.machine;
    if (!m) {
      localIndices.push(i);
    } else {
      if (!remoteByMachine.has(m)) remoteByMachine.set(m, []);
      remoteByMachine.get(m).push(i);
    }
  }

  const orderedIndices = [...localIndices];
  for (const idxs of remoteByMachine.values()) {
    for (const idx of idxs) orderedIndices.push(idx);
  }

  const out = new Array(n);
  for (let slotIdx = 0; slotIdx < orderedIndices.length; slotIdx++) {
    out[orderedIndices[slotIdx]] = slots[slotIdx];
  }
  return applyCustom(out);
}

function resolveMachineVisualStatus(machineName, machineMetaByName, pal) {
  const meta = machineMetaByName.get(machineName) || null;
  const rawState = String(meta?.state || "").toLowerCase().trim();
  const rawLayout = String(meta?.layout || "").toLowerCase().trim();

  if (
    rawState === "needs_login" ||
    rawState === "needs login" ||
    rawState === "auth_required" ||
    rawState === "error" ||
    rawState === "failed"
  ) {
    return {
      dotColor: pal.machineLogin,
      label: rawState === "error" || rawState === "failed" ? "error" : "needs login",
      badgeSuffix: "needs login",
      why: meta?.why || "",
    };
  }
  if (
    rawState === "asleep" ||
    rawState === "offline" ||
    rawState === "disconnected" ||
    rawState === "unreachable" ||
    rawLayout === "unavailable"
  ) {
    const lbl = rawState || "offline";
    return {
      dotColor: pal.machineOffline,
      label: lbl,
      badgeSuffix: lbl,
      why: meta?.why || "",
    };
  }
  if (rawState === "connecting" || rawState === "loading" || rawLayout === "loading") {
    return {
      dotColor: pal.machineLoading,
      label: "connecting",
      badgeSuffix: "connecting",
      why: meta?.why || "",
    };
  }
  return {
    dotColor: pal.machineConnected,
    label: "connected",
    badgeSuffix: "",
    why: meta?.why || "",
  };
}

export function renderMachineStarSystems(spaceList, basePositions, machinesList, fgX, fgY, z, vpW, vpH, pal, handlers) {
  const groups = new Map();
  for (let i = 0; i < spaceList.length; i++) {
    const sp = spaceList[i];
    if (!sp || !sp.machine) continue;
    const mName = String(sp.machine).trim();
    if (!mName) continue;
    if (!groups.has(mName)) groups.set(mName, []);
    groups.get(mName).push({ sp, worldPos: basePositions[i], idx: i });
  }
  if (groups.size === 0) return [];

  const machineMetaByName = new Map();
  if (Array.isArray(machinesList)) {
    for (const m of machinesList) {
      if (m && typeof m.name === "string" && m.name.trim()) {
        machineMetaByName.set(m.name.trim(), m);
      }
    }
  }

  const fSmall = Math.max(4, SMALL_FONT * z);
  const lhSmall = `${Math.max(5.5, 14 * z).toFixed(2)}px`;
  const fTiny = Math.max(3.5, TINY_FONT * z);
  const lhTiny = `${Math.max(5, 13 * z).toFixed(2)}px`;

  const els = [];
  for (const [machineName, entries] of groups.entries()) {
    const mid = sanitizeId(machineName);
    const status = resolveMachineVisualStatus(machineName, machineMetaByName, pal);

    // Pure world-space anchor so relay header & beams scale rigidly with zoom!
    let sumWX = 0;
    let minWorldTop = Infinity;
    for (const entry of entries) {
      sumWX += entry.worldPos.x;
      const topEdge = entry.worldPos.y - Math.max(88, Math.round(entry.worldPos.orbitRy * 0.92));
      if (topEdge < minWorldTop) minWorldTop = topEdge;
    }

    const markerWorldX = sumWX / entries.length;
    const markerWorldY = Math.min(minWorldTop - 22, entries[0].worldPos.y - 108);
    const markerSX = markerWorldX * z + fgX;
    const markerSY = markerWorldY * z + fgY;
    const relayAnchor = { x: markerSX, y: markerSY + 14 * z };

    // Sleek faint dashed orbital connector from the System Relay Marker to each Space on this machine
    const beamColor = withAlpha(status.dotColor, "5C");
    for (const entry of entries) {
      const targetPt = {
        x: entry.worldPos.x * z + fgX,
        y: (entry.worldPos.y - Math.min(74, Math.round(entry.worldPos.orbitRy * 0.72))) * z + fgY,
      };
      if (
        Math.max(relayAnchor.x, targetPt.x) < -60 ||
        Math.min(relayAnchor.x, targetPt.x) > vpW + 60 ||
        Math.max(relayAnchor.y, targetPt.y) < -60 ||
        Math.min(relayAnchor.y, targetPt.y) > vpH + 60
      ) {
        continue;
      }
      const beamDots = renderRelayBeam(
        `orrery-sysrelay-${mid}-${sanitizeId(entry.sp.id || entry.idx)}`,
        relayAnchor,
        targetPt,
        beamColor,
        z
      );
      for (const dot of beamDots) els.push(dot);
    }

    const displayName = machineName.length > 20 ? `${machineName.slice(0, 19)}~` : machineName;
    const estWidth = Math.max(
      48,
      ((displayName.length + (status.badgeSuffix ? status.badgeSuffix.length + 3 : 0)) * 7 + 28) * z
    );
    if (markerSX + estWidth / 2 < -40 || markerSX - estWidth / 2 > vpW + 40 || markerSY < -48 || markerSY > vpH + 48) {
      continue;
    }

    const spCount = entries.length;
    const tipParts = [
      `${machineName} · ${status.label}`,
      `${spCount} ${spCount === 1 ? "space" : "spaces"}`,
    ];
    if (status.why) tipParts.push(status.why);
    const tip = `${tipParts.join(" · ")}\nclick: manage machine · right-click: machine menu`;

    const marker = h_flex()
      .id(`orrery-machine-relay-${mid}`)
      .absolute()
      .left(Math.round(markerSX - estWidth / 2))
      .top(Math.round(markerSY))
      .items_center()
      .gap(Math.max(2, Math.round(5 * z)))
      .px(Math.max(3, Math.round(7 * z)))
      .py(Math.max(1, Math.round(2 * z)))
      .bg(pal.machineBg)
      .border_1()
      .border_color(withAlpha(status.dotColor, "66"))
      .cursor_pointer()
      .hover((s) => s.bg(pal.collarHover).border_color(status.dotColor))
      .tooltip(tip)
      .on_mouse_down("left", (_e, cx) => {
        cx.stop_propagation();
      })
      .on_mouse_down("right", (e, cx) => {
        cx.stop_propagation();
        handlers?.onMachineRightClick?.(machineName, e, cx);
      })
      .on_click((e, cx) => {
        cx.stop_propagation();
        handlers?.onMachineClick?.(machineName, e, cx);
      })
      .child(
        div()
          .id(`orrery-machine-dot-${mid}`)
          .font_family(MONO)
          .text_size(fTiny)
          .line_height(lhTiny)
          .font_bold()
          .text_color(status.dotColor)
          .whitespace_nowrap()
          .child("●")
      )
      .child(
        div()
          .font_family(MONO)
          .text_size(fSmall)
          .line_height(lhSmall)
          .font_bold()
          .text_color(pal.title)
          .whitespace_nowrap()
          .child(displayName)
      )
      .when(Boolean(status.badgeSuffix) && z >= 0.45, (el) =>
        el.child(
          div()
            .font_family(MONO)
            .text_size(fTiny)
            .line_height(lhTiny)
            .text_color(status.dotColor)
            .whitespace_nowrap()
            .child(status.badgeSuffix)
        )
      );

    els.push(marker);
  }

  return els;
}

function renderOrbitRing(idPrefix, cx, cy, rx, ry, color, dotCount = 24, z = 1.0, { hasBlocked = false, pal = null } = {}) {
  const dots = [];
  const fTiny = Math.max(3.5, TINY_FONT * z);
  const lhTinyNum = Math.max(4.5, 13 * z);
  const lhTiny = `${lhTinyNum.toFixed(2)}px`;
  const halfW = fTiny * 0.3;
  const halfH = lhTinyNum * 0.5;
  // When a Space hosts a blocked agent, 2 deterministic orbit dots softly glitch with signal static
  const glitchIdxA = hasBlocked ? Math.floor(dotCount * 0.25) : -1;
  const glitchIdxB = hasBlocked ? Math.floor(dotCount * 0.72) : -1;
  for (let i = 0; i < dotCount; i++) {
    const angle = (Math.PI * 2 * i) / dotCount;
    const px = Math.round(cx + Math.cos(angle) * rx - halfW);
    const py = Math.round(cy + Math.sin(angle) * ry - halfH);
    if (i === glitchIdxA || i === glitchIdxB) {
      dots.push(
        div()
          .id(`${idPrefix}-od-${i}`)
          .absolute()
          .left(px)
          .top(py)
          .font_family(MONO)
          .text_size(fTiny)
          .line_height(lhTiny)
          .text_color(pal?.voidDreadHi || color)
          .bg(CLEAR)
          .frames(
            i === glitchIdxA
              ? ["·", "·", "░", "×", "·", "·", "·"]
              : ["·", "·", "·", "·", "▓", "░", "·"],
            i === glitchIdxA ? 520 : 680
          )
      );
      continue;
    }
    const ch = i % 2 === 0 ? "·" : ".";
    dots.push(
      div()
        .id(`${idPrefix}-od-${i}`)
        .absolute()
        .left(px)
        .top(py)
        .font_family(MONO)
        .text_size(fTiny)
        .line_height(lhTiny)
        .text_color(color)
        .bg(CLEAR)
        .child(ch)
    );
  }
  return dots;
}

function renderRelayBeam(idPrefix, fromPt, toPt, color, z = 1.0) {
  const dots = [];
  const dist = Math.hypot(toPt.x - fromPt.x, toPt.y - fromPt.y);
  const stepPx = Math.max(12, 26 * z);
  const steps = Math.max(4, Math.min(20, Math.floor(dist / stepPx)));
  const fTiny = Math.max(3.5, TINY_FONT * z);
  const lhTiny = `${Math.max(4.5, 13 * z).toFixed(2)}px`;
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const px = Math.round(fromPt.x + (toPt.x - fromPt.x) * t);
    const py = Math.round(fromPt.y + (toPt.y - fromPt.y) * t);
    dots.push(
      div()
        .id(`${idPrefix}-rb-${i}`)
        .absolute()
        .left(px)
        .top(py)
        .font_family(MONO)
        .text_size(fTiny)
        .line_height(lhTiny)
        .text_color(color)
        .bg(CLEAR)
        .child(i % 2 === 0 ? "-" : ".")
    );
  }
  return dots;
}

function renderMoonlet(idPrefix, idx, cx, cy, rx, ry, dirtyCount, pal, z = 1.0) {
  const dirX = idx % 2 === 0 ? 1 : -1;
  const dirY = idx % 3 === 0 ? -1 : 1;
  const pxRx = Math.max(24, Math.round(rx * 0.72 * z));
  const pxRy = Math.max(18, Math.round(ry * 0.72 * z));
  const periodX = 11200 + idx * 1900;
  const periodY = 8300 + idx * 1500;
  const moonCh = dirtyCount > 0 ? "*" : "o";
  const moonColor = dirtyCount > 0 ? pal.dirty : pal.moonNatural;
  const fSize = Math.max(4, Math.round(TINY_FONT * z));
  const lH = `${Math.max(5, Math.round(13 * z))}px`;

  const moonGlyph = div()
    .id(`${idPrefix}-moon-glyph`)
    .font_family(MONO)
    .text_size(fSize)
    .line_height(lH)
    .text_color(moonColor)
    .bg(CLEAR)
    .child(moonCh);

  // While zoomed out, anchor cleanly at scaled orbital radius so GPUI `.loop` never resets phase
  if (z < 0.99) {
    const angle = (idx * 2.1) + 0.7;
    const mx = Math.round(cx + Math.cos(angle) * pxRx - Math.round(3 * z));
    const my = Math.round(cy + Math.sin(angle) * pxRy - Math.round(5 * z));
    return div()
      .id(`${idPrefix}-moon-static`)
      .absolute()
      .left(mx)
      .top(my)
      .bg(CLEAR)
      .child(moonGlyph);
  }

  const yOrb = div()
    .id(`${idPrefix}-moon-y`)
    .relative()
    .bg(CLEAR)
    .loop("top", { from: -pxRy * dirY, to: pxRy * dirY, period: periodY, easing: "ease-in-out" })
    .child(moonGlyph);

  return div()
    .id(`${idPrefix}-moon-x`)
    .absolute()
    .left(Math.round(cx - 4))
    .top(Math.round(cy - 6))
    .bg(CLEAR)
    .child(
      div()
        .id(`${idPrefix}-moon-x-loop`)
        .relative()
        .bg(CLEAR)
        .loop("left", { from: pxRx * dirX, to: -pxRx * dirX, period: periodX, easing: "ease-in-out" })
        .child(yOrb)
    );
}

export function renderPlanetoid(sp, idx, pos, { basePos = null, isActive, hasBlocked, isDragging = false, spAgents = [], gitInfo, pal, handlers, singleSpace, z = 1.0 }) {
  const sid = sanitizeId(sp.id || `sp${idx}`);
  const variant = hashString(sp.id || sp.name || String(idx)) % 10;
  const built = buildPlanetoidRows(variant, sid, pal);

  const fMain = Math.max(3.5, FONT_SIZE * z);
  const lhMainNum = Math.max(4.5, CELL_H * z);
  const lhMain = `${lhMainNum.toFixed(2)}px`;
  const fTitle = Math.max(4, 12 * z);
  const fSmall = Math.max(3.5, SMALL_FONT * z);
  const lhSmall = `${Math.max(4.5, 14 * z).toFixed(2)}px`;
  const fTiny = Math.max(3.5, TINY_FONT * z);
  const lhTiny = `${Math.max(4.5, 13 * z).toFixed(2)}px`;

  const measured = measureSculpture(built.rows, fMain, lhMainNum);
  const planetW = measured.width;
  const planetH = measured.height;
  const scaledRx = Math.max(24, pos.orbitRx * z);
  const scaledRy = Math.max(18, pos.orbitRy * z);
  const els = [];

  // Dotted orbital path ring around the planetoid (scales smoothly with z!)
  const ringColor = hasBlocked ? pal.orbitBlocked : isActive ? pal.orbitActive : pal.orbitDot;
  const ringNodes = renderOrbitRing(
    `orrery-sp-${sid}`,
    pos.x,
    pos.y,
    scaledRx,
    scaledRy,
    ringColor,
    singleSpace ? 28 : 22,
    z,
    { hasBlocked, pal }
  );
  for (const r of ringNodes) els.push(r);

  // Tiny orbiting natural moon tracing a curved elliptical orbit around every planetoid
  els.push(renderMoonlet(`orrery-sp-${sid}`, idx, pos.x, pos.y, pos.orbitRx, pos.orbitRy, gitInfo.dirtyCount, pal, z));

  // Planetoid sculpture + optional pulsing SOS crown + remote machine beacon
  const tabs = Array.isArray(sp.tabs) ? sp.tabs : [];
  const multiTab = tabs.length > 1;
  const spName = cleanSpaceName(sp);
  const rawSpName = (sp && typeof sp.name === "string" && sp.name.trim()) || spName;
  const tabCountLabel = `${tabs.length} ${tabs.length === 1 ? "tab" : "tabs"}`;
  const spHead = [
    `${sp.machine ? `${sp.machine}:` : ""}${rawSpName}`,
    gitInfo.branch ? `(${gitInfo.branch}${gitInfo.dirtyCount > 0 ? ` · ${gitInfo.dirtyCount}*` : ""})` : "",
  ]
    .filter(Boolean)
    .join(" ");
  const spTip =
    (typeof handlers?.spaceTooltip === "function" && handlers.spaceTooltip(sp)) ||
    `${spHead} · ${tabCountLabel}\nclick: open · drag: move · double-click: rename · right-click: menu`;

  const sculpture = renderSculpture(`orrery-planet-${sid}`, built.rows, {
    fontSize: fMain,
    lineHeight: lhMain,
    color: pal.title,
  });

  const planetStack = v_flex()
    .id(`orrery-planet-stack-${sid}`)
    .items_center()
    .bg(CLEAR)
    .when(hasBlocked, (el) =>
      el.child(
        div()
          .id(`orrery-planet-sos-${sid}`)
          .mb(Math.max(1, Math.round(2 * z)))
          .px(Math.max(2, Math.round(5 * z)))
          .py(1)
          .bg(pal.blockedBg)
          .border_1()
          .border_color(pal.blocked)
          .font_family(MONO)
          .text_size(fTiny)
          .line_height(lhTiny)
          .font_bold()
          .text_color(pal.blockedHi)
          .whitespace_nowrap()
          .loop("opacity", { from: 0.4, to: 1.0, period: 750, easing: "ease-in-out" })
          .child("! INPUT")
      )
    )
    .when(Boolean(sp.machine), (el) =>
      el.child(
        div()
          .id(`orrery-planet-ssh-${sid}`)
          .mb(1)
          .px(Math.max(2, Math.round(4 * z)))
          .bg(pal.canvas)
          .font_family(MONO)
          .text_size(fTiny)
          .line_height(lhTiny)
          .text_color(pal.remote)
          .whitespace_nowrap()
          .child(`@${sp.machine}`)
      )
    )
    .child(sculpture);

  let planetHit = div()
    .id(`orrery-planet-hit-${sid}`)
    .bg(CLEAR)
    .on_mouse_down("left", (e, cx) => {
      cx.stop_propagation();
      handlers?.onSpaceMouseDown?.(sp, basePos || pos, e, cx);
    })
    .on_mouse_down("right", (e, cx) => {
      cx.stop_propagation();
      handlers?.onSpaceRightClick?.(sp, e, cx);
    })
    .child(planetStack);
  planetHit = isDragging ? planetHit.cursor_grabbing() : planetHit.cursor_grab().tooltip(spTip);

  // Zero-gravity gentle float at 100% live zoom; crisp static anchor while zooming or dragging
  const planetInner =
    z >= 0.99 && !isDragging
      ? div()
          .id(`orrery-planet-float-${sid}`)
          .relative()
          .bg(CLEAR)
          .loop("top", { from: -5, to: 5, period: 6200 + idx * 1100, easing: "ease-in-out" })
          .child(planetHit)
      : planetHit;

  const extraTop = Math.round(((hasBlocked ? 18 : 0) + (sp.machine ? 14 : 0)) * z);
  els.push(
    div()
      .id(`orrery-planet-anchor-${sid}`)
      .absolute()
      .left(Math.round(pos.x - planetW / 2))
      .top(Math.round(pos.y - planetH / 2 - extraTop))
      .bg(CLEAR)
      .child(planetInner)
  );

  // Crystal-Clear Orbital Collar directly beneath the Planetoid (scales proportionally!)
  const collarW = Math.max(96, Math.round(248 * z));
  const lhTitle = `${Math.max(6, Math.round(15 * z))}px`;

  let titleBtn = h_flex()
    .id(`orrery-collar-title-${sid}`)
    .w_full()
    .min_w(0)
    .items_center()
    .justify_center()
    .overflow_hidden()
    .gap(Math.max(2, Math.round(5 * z)))
    .px(Math.max(2, Math.round(5 * z)))
    .py(Math.max(0, Math.round(1 * z)))
    .bg(CLEAR)
    .hover((s) => s.bg(pal.collarHover))
    .on_mouse_down("left", (e, cx) => {
      cx.stop_propagation();
      handlers?.onSpaceMouseDown?.(sp, basePos || pos, e, cx);
    })
    .when(isActive, (el) =>
      el.child(
        div()
          .flex_none()
          .font_family(MONO)
          .text_size(fTiny)
          .line_height(lhTitle)
          .text_color(hasBlocked ? pal.blockedHi : pal.titleActive)
          .whitespace_nowrap()
          .child("◆")
      )
    )
    .child(
      div()
        .min_w(0)
        .font_family(MONO)
        .text_size(fTitle)
        .line_height(lhTitle)
        .font_bold()
        .text_color(hasBlocked ? pal.blockedHi : isActive ? pal.titleActive : pal.title)
        .truncate()
        .child(spName)
    )
    .when(Boolean(gitInfo.branch) && z >= 0.45, (el) =>
      el.child(
        div()
          .min_w(0)
          .max_w(Math.max(44, Math.round(96 * z)))
          .font_family(MONO)
          .text_size(fSmall)
          .line_height(lhSmall)
          .text_color(pal.branch)
          .truncate()
          .child(gitInfo.branch)
      )
    )
    .when(gitInfo.dirtyCount > 0 && z >= 0.45, (el) =>
      el.child(
        div()
          .flex_none()
          .font_family(MONO)
          .text_size(fSmall)
          .line_height(lhSmall)
          .text_color(pal.dirty)
          .whitespace_nowrap()
          .child(`${gitInfo.dirtyCount}*`)
      )
    );
  titleBtn = isDragging ? titleBtn.cursor_grabbing() : titleBtn.cursor_grab().tooltip(spTip);

  // Informative clickable tab chips: active underlined in accent, colored agent status dot, crisp per-tab tooltips
  const tabEls = tabs.map((tb, tIdx) => {
    const tabIdx = tb.index ?? tIdx + 1;
    const label = cleanTabChipLabel(tb, tIdx);
    const activeTab = Boolean(tb.active);
    const tbId = sanitizeId(tb.id || `t${tIdx}`);
    const dotStatus = resolveTabAgentStatus(tb, spAgents);
    const dotColor = tabStatusDotColor(dotStatus, pal);
    const tipStatus = tb.status || dotStatus || "";
    const fallbackTip = `Tab ${tb.named && tb.name ? tb.name : tabIdx} in ${rawSpName}${tipStatus ? ` · ${tipStatus}` : ""}`;
    const tbTip =
      (typeof handlers?.tabTooltip === "function" && handlers.tabTooltip(sp, tb)) ||
      fallbackTip;
    const chipBg = multiTab
      ? activeTab
        ? withAlpha(pal.tabActive, "18")
        : withAlpha(pal.collarHover, "66")
      : CLEAR;

    return h_flex()
      .id(`orrery-tab-${sid}-${tbId}`)
      .items_center()
      .gap(Math.max(1, Math.round(3 * z)))
      .px(Math.max(2, Math.round(4 * z)))
      .py(Math.max(0, Math.round(1 * z)))
      .bg(chipBg)
      .border_b_1()
      .border_color(activeTab ? pal.tabActive : CLEAR)
      .cursor_pointer()
      .hover((s) => s.bg(pal.collarHover).text_color(pal.titleActive))
      .font_family(MONO)
      .text_size(fSmall)
      .line_height(lhSmall)
      .when(activeTab, (el) => el.font_bold())
      .text_color(activeTab ? pal.tabActive : pal.tabInactive)
      .whitespace_nowrap()
      .tooltip(tbTip)
      .on_mouse_down("left", (_e, cx) => {
        cx.stop_propagation();
      })
      .on_click((_e, cx) => {
        cx.stop_propagation();
        if (handlers?.onTabClick) handlers.onTabClick(sp, tb, cx);
      })
      .when(Boolean(dotColor), (el) =>
        el.child(
          div()
            .font_family(MONO)
            .text_size(fTiny)
            .line_height(lhSmall)
            .font_bold()
            .text_color(dotColor)
            .whitespace_nowrap()
            .child("•")
        )
      )
      .child(label);
  });

  tabEls.push(
    div()
      .id(`orrery-tab-new-${sid}`)
      .px(Math.max(2, Math.round(4 * z)))
      .py(Math.max(0, Math.round(1 * z)))
      .bg(CLEAR)
      .border_b_1()
      .border_color(CLEAR)
      .cursor_pointer()
      .hover((s) => s.bg(pal.collarHover).text_color(pal.tabActive))
      .font_family(MONO)
      .text_size(fSmall)
      .line_height(lhSmall)
      .text_color(pal.tabAdd)
      .whitespace_nowrap()
      .tooltip(`New terminal in ${rawSpName}`)
      .on_mouse_down("left", (_e, cx) => {
        cx.stop_propagation();
      })
      .on_click((_e, cx) => {
        cx.stop_propagation();
        if (handlers?.onNewTab) handlers.onNewTab(sp, cx);
      })
      .child("+")
  );

  const collarHairline = isDragging ? pal.accent : hasBlocked ? pal.blocked : isActive ? pal.titleActive : pal.collarBorder;
  const showReticles = (isActive || hasBlocked || isDragging) && z >= 0.55;
  const reticleCol = isDragging ? pal.accent : hasBlocked ? pal.blocked : withAlpha(pal.titleActive, "99");

  const collar = v_flex()
    .id(`orrery-collar-${sid}`)
    .absolute()
    .left(Math.round(pos.x - collarW / 2))
    .top(Math.round(pos.y + planetH / 2 + Math.round(8 * z)))
    .w(collarW)
    .overflow_hidden()
    .items_center()
    .gap(Math.max(1, Math.round(2 * z)))
    .pt(Math.max(2, Math.round(4 * z)))
    .pb(Math.max(1, Math.round(3 * z)))
    .px(Math.max(2, Math.round(6 * z)))
    .bg(pal.collarBg)
    .border_t_1()
    .border_color(collarHairline)
    .on_mouse_down("left", (_e, cx) => {
      cx.stop_propagation();
    })
    .on_mouse_down("right", (e, cx) => {
      cx.stop_propagation();
      handlers?.onSpaceRightClick?.(sp, e, cx);
    })
    .when(showReticles, (rEl) =>
      rEl
        .child(
          div()
            .id(`orrery-collar-rtl-${sid}`)
            .absolute()
            .left(2)
            .top(0)
            .font_family(MONO)
            .text_size(fTiny)
            .line_height(lhTiny)
            .text_color(reticleCol)
            .child("┌")
        )
        .child(
          div()
            .id(`orrery-collar-rtr-${sid}`)
            .absolute()
            .right(2)
            .top(0)
            .font_family(MONO)
            .text_size(fTiny)
            .line_height(lhTiny)
            .text_color(reticleCol)
            .child("┐")
        )
    )
    .child(titleBtn)
    .when(z >= 0.42, (el) =>
      el.child(
        h_flex()
          .id(`orrery-tabs-${sid}`)
          .flex_wrap()
          .items_center()
          .justify_center()
          .gap(Math.max(2, Math.round(4 * z)))
          .bg(CLEAR)
          .children(tabEls)
      )
    );

  els.push(collar);

  return els;
}

// --- Layer 3: Continuously Orbiting Agent Spacecraft & Sub-Agent Probes ---

export function renderAgentCraft(ag, orbitIdx, centerPos, isOpen, pal, handlers, z = 1.0) {
  const aid = sanitizeId(ag.address || `ag${orbitIdx}`);
  const status = ag.status || "idle";
  const name = cleanCallsign(ag);
  const elapsed = formatElapsedCompact(ag);

  const isBlocked = status === "blocked";
  const isWorking = status === "working";
  const isDone = status === "done";

  const mainColor = isBlocked ? pal.blockedHi : isWorking ? pal.workingHi : isDone ? pal.doneHi : pal.idleHi;
  const hullColor = isBlocked ? pal.blocked : isWorking ? pal.working : isDone ? pal.done : pal.idle;
  const hoverBg = isBlocked ? pal.blockedBg : isWorking ? pal.workingBg : isDone ? pal.doneBg : pal.idleBg;
  const spanBg = isBlocked ? pal.blockedBg : CLEAR;

  const fSprite = Math.max(4, Math.round(12 * z));
  const lhSprite = `${Math.max(5, Math.round(15 * z))}px`;
  const fSmall = Math.max(4, Math.round(SMALL_FONT * z));
  const lhSmall = `${Math.max(5, Math.round(14 * z))}px`;
  const fTiny = Math.max(4, Math.round(TINY_FONT * z));
  const lhTiny = `${Math.max(5, Math.round(13 * z))}px`;

  // Clean left-right symmetrical spacecraft sprites so orbital motion looks sleek in all directions
  let craftRows;
  if (isBlocked) {
    craftRows = [
      [
        {
          id: `orrery-ag-sos-${aid}`,
          frames: ["«!<!>!»", " !(!)! ", "«!<!>!»", "  (+)  "],
          framesMs: 460,
          color: pal.blockedHi,
          bg: spanBg,
          bold: true,
        },
      ],
    ];
  } else if (isWorking) {
    craftRows = [
      [
        {
          id: `orrery-ag-wake-l-${aid}`,
          frames: ["·-", ". ", "  ", ". "],
          framesMs: 320,
          color: pal.working,
          bg: spanBg,
        },
        {
          id: `orrery-ag-hull-${aid}`,
          frames: ["<◈>", "(✦)", "<◈>", "(*)"],
          framesMs: 320,
          color: pal.workingHi,
          bg: spanBg,
          bold: true,
        },
        {
          id: `orrery-ag-wake-r-${aid}`,
          frames: ["-·", " .", "  ", " ."],
          framesMs: 320,
          color: pal.working,
          bg: spanBg,
        },
      ],
    ];
  } else if (isDone) {
    craftRows = [
      [
        { text: "‹", color: pal.done, bg: spanBg },
        { text: "◈", color: pal.doneHi, bg: spanBg, bold: true },
        { text: "›", color: pal.done, bg: spanBg },
      ],
    ];
  } else {
    craftRows = [
      [
        { text: "<", color: pal.idle, bg: spanBg },
        { text: "·", color: pal.idleHi, bg: spanBg },
        { text: ">", color: pal.idle, bg: spanBg },
      ],
    ];
  }

  const craftArt = renderSculpture(`orrery-ag-art-${aid}`, craftRows, {
    fontSize: fSprite,
    lineHeight: lhSprite,
    color: mainColor,
  });

  const labelRow = h_flex()
    .id(`orrery-ag-lbl-${aid}`)
    .items_center()
    .gap(Math.max(2, Math.round(4 * z)))
    .bg(CLEAR)
    .child(
      div()
        .font_family(MONO)
        .text_size(fSmall)
        .line_height(lhSmall)
        .font_bold()
        .text_color(mainColor)
        .whitespace_nowrap()
        .child(name)
    )
    .when(!isBlocked && Boolean(elapsed) && z >= 0.55, (el) =>
      el.child(
        div()
          .font_family(MONO)
          .text_size(fTiny)
          .line_height(lhTiny)
          .text_color(pal.muted)
          .whitespace_nowrap()
          .child(elapsed)
      )
    )
    .when(isOpen, (el) =>
      el.child(
        div()
          .font_family(MONO)
          .text_size(fSmall)
          .line_height(lhSmall)
          .font_bold()
          .text_color(pal.openTag)
          .whitespace_nowrap()
          .child("•")
      )
    );

  const tip =
    (handlers?.agentTooltip && handlers.agentTooltip(ag)) ||
    `${name} · ${status}${elapsed ? ` (${elapsed})` : ""} · click: open window · right-click: peek`;

  const cardInner = v_flex()
    .id(`orrery-ag-card-${aid}`)
    .items_center()
    .px(Math.max(2, Math.round(5 * z)))
    .py(Math.max(1, Math.round(2 * z)))
    .bg(isBlocked ? pal.blockedBg : CLEAR)
    .border_1()
    .border_color(isBlocked ? pal.blocked : CLEAR)
    .hover((s) => s.border_color(isBlocked ? pal.blocked : isOpen ? pal.openTag : hullColor).bg(hoverBg))
    .child(craftArt)
    .child(labelRow);

  const visual = isBlocked
    ? div()
        .id(`orrery-ag-pulse-${aid}`)
        .bg(CLEAR)
        .loop("opacity", { from: 0.40, to: 1.0, period: 650, easing: "ease-in-out" })
        .child(cardInner)
    : cardInner;

  const clickable = div()
    .id(`orrery-ag-hit-${aid}`)
    .bg(CLEAR)
    .cursor_pointer()
    .tooltip(tip)
    .on_mouse_down("left", (_e, cx) => {
      cx.stop_propagation();
    })
    .on_mouse_down("right", (e, cx) => {
      cx.stop_propagation();
      if (handlers?.onAgentRightClick) handlers.onAgentRightClick(ag, e, cx);
    })
    .on_click((_e, cx) => {
      cx.stop_propagation();
      if (handlers?.onAgentClick) handlers.onAgentClick(ag, cx);
    })
    .child(visual);

  const tier = orbitIdx % 2;
  const scale = isBlocked ? 0.72 : 1.0 + tier * 0.24;
  const rx = Math.max(76, Math.round(centerPos.orbitRx * scale));
  const ry = Math.max(54, Math.round(centerPos.orbitRy * scale));

  // Estimate actual card width & height dynamically from callsign + elapsed + padding so
  // short names ("pi") and long names ("claude-code") both orbit centered on the ring!
  const spriteW = measureSculpture(craftRows, fSprite, Math.max(5, Math.round(15 * z))).width;
  const lblGap = Math.max(2, Math.round(4 * z));
  const lblW =
    [...name].length * fSmall * 0.6 +
    (!isBlocked && Boolean(elapsed) && z >= 0.55 ? lblGap + [...elapsed].length * fTiny * 0.6 : 0) +
    (isOpen ? lblGap + fSmall * 0.6 : 0);
  const padX = Math.max(2, Math.round(5 * z)) * 2 + 2;
  const padY = Math.max(1, Math.round(2 * z)) * 2 + 2;
  const halfCardW = Math.round((Math.max(spriteW, lblW) + padX) / 2);
  const halfCardH = Math.round((Math.max(5, Math.round(15 * z)) + Math.max(5, Math.round(14 * z)) + padY) / 2);

  // While zoomed out, position cleanly at scaled orbital radius (scales 1:1 with Space, ZERO loop jitter!)
  if (z < 0.99) {
    const angle = orbitIdx * 1.85 - 0.65;
    const ax = Math.round(centerPos.x + Math.cos(angle) * rx * z - halfCardW);
    const ay = Math.round(centerPos.y + Math.sin(angle) * ry * z - halfCardH);
    return div()
      .id(`orrery-ag-zoomed-${aid}`)
      .absolute()
      .left(ax)
      .top(ay)
      .bg(CLEAR)
      .child(clickable);
  }

  const dirX = orbitIdx % 2 === 0 ? 1 : -1;
  const dirY = orbitIdx % 3 === 0 ? 1 : -1;
  const periodX = isBlocked ? 22000 : 15800 + orbitIdx * 2900;
  const periodY = isBlocked ? 17200 : 11400 + orbitIdx * 2100;

  const yOrb = div()
    .id(`orrery-ag-orby-${aid}`)
    .relative()
    .bg(CLEAR)
    .loop("top", { from: -ry * dirY, to: ry * dirY, period: periodY, easing: "ease-in-out" })
    .child(clickable);

  const xOrb = div()
    .id(`orrery-ag-orbx-${aid}`)
    .relative()
    .bg(CLEAR)
    .loop("left", { from: -rx * dirX, to: rx * dirX, period: periodX, easing: "ease-in-out" })
    .child(yOrb);

  return div()
    .id(`orrery-ag-anchor-${aid}`)
    .absolute()
    .left(Math.round(centerPos.x - halfCardW))
    .top(Math.round(centerPos.y - halfCardH))
    .bg(CLEAR)
    .child(xOrb);
}

export function renderSubAgentProbe(sub, subIdx, centerPos, pal, handlers, z = 1.0) {
  const sid = sanitizeId(sub.address || `sub${subIdx}`);
  const rawName = sub.program?.name || sub.app || sub.title || "probe";
  const shortLabel = String(rawName).trim().slice(0, 12) || "probe";
  const rx = Math.max(52, Math.round(centerPos.orbitRx * 0.62));
  const ry = Math.max(38, Math.round(centerPos.orbitRy * 0.62));
  const dirX = subIdx % 2 === 0 ? -1 : 1;
  const dirY = subIdx % 2 === 0 ? 1 : -1;
  const fTiny = Math.max(4, Math.round(TINY_FONT * z));
  const lhTiny = `${Math.max(5, Math.round(13 * z))}px`;

  const probeEl = h_flex()
    .id(`orrery-sub-hit-${sid}`)
    .items_center()
    .gap(Math.max(1, Math.round(3 * z)))
    .px(Math.max(1, Math.round(3 * z)))
    .bg(pal.canvas)
    .cursor_pointer()
    .tooltip(`sub-agent probe: ${shortLabel} · click to open`)
    .on_mouse_down("left", (_e, cx) => {
      cx.stop_propagation();
    })
    .on_mouse_down("right", (_e, cx) => {
      cx.stop_propagation();
    })
    .on_click((_e, cx) => {
      cx.stop_propagation();
      if (handlers?.onSubAgentClick) handlers.onSubAgentClick(sub, cx);
    })
    .child(
      div()
        .id(`orrery-sub-glyph-${sid}`)
        .font_family(MONO)
        .text_size(fTiny)
        .line_height(lhTiny)
        .text_color(pal.subProbe)
        .frames(["+", "o", "+"], 680)
    )
    .child(
      div()
        .font_family(MONO)
        .text_size(fTiny)
        .line_height(lhTiny)
        .text_color(pal.muted)
        .whitespace_nowrap()
        .child(shortLabel)
    );

  if (z < 0.99) {
    const angle = subIdx * 2.3 + 0.9;
    return div()
      .id(`orrery-sub-zoomed-${sid}`)
      .absolute()
      .left(Math.round(centerPos.x + Math.cos(angle) * rx * z - Math.round(24 * z)))
      .top(Math.round(centerPos.y + Math.sin(angle) * ry * z - Math.round(8 * z)))
      .bg(CLEAR)
      .child(probeEl);
  }

  const yOrb = div()
    .id(`orrery-sub-orby-${sid}`)
    .relative()
    .bg(CLEAR)
    .loop("top", { from: -ry * dirY, to: ry * dirY, period: 7100 + subIdx * 1300, easing: "ease-in-out" })
    .child(probeEl);

  const xOrb = div()
    .id(`orrery-sub-orbx-${sid}`)
    .relative()
    .bg(CLEAR)
    .loop("left", { from: -rx * dirX, to: rx * dirX, period: 9700 + subIdx * 1700, easing: "ease-in-out" })
    .child(yOrb);

  return div()
    .id(`orrery-sub-anchor-${sid}`)
    .absolute()
    .left(Math.round(centerPos.x - 24))
    .top(Math.round(centerPos.y - 8))
    .bg(CLEAR)
    .child(xOrb);
}

// --- Layer 4: Minimal Obsidian Field Notes in Space ---
// Sharp, atmospheric dark-obsidian note cards with a 2px void-indigo/teal/amber edge bar,
// crisp `◇`/`◆` header, and up to 3 readable dimmed preview lines — fits the deep-space
// cosmic-horror aesthetic with zero sticky-note cartoon chrome.

function extractNoteLines(note) {
  if (!note || typeof note !== "object") {
    return { title: "untitled", bodyLines: [], hasText: false, tooltipBody: "Empty note" };
  }
  const rawText = typeof note.text === "string" ? note.text : "";
  const cleaned = rawText
    .replace(/\r/g, "")
    .split("\n")
    .map((line) => line.replace(/^\s*(?:#+|>|[-*+]\s+\[[ xX]\]|[-*+])\s*/, "").trim())
    .filter((line) => line.length > 0);

  const explicitTitle = typeof note.title === "string" ? note.title.trim() : "";
  const title = cleaned[0] || explicitTitle || "untitled";
  const bodyLines = cleaned.slice(1, 4);
  const hasText = cleaned.length > 0 || explicitTitle.length > 0;
  const trimmed = rawText.trim();
  const tooltipBody = trimmed
    ? trimmed.length > 160
      ? `${trimmed.slice(0, 158)}..`
      : trimmed
    : "Empty note";

  return { title, bodyLines, hasText, tooltipBody };
}

export function renderNoteObject(note, idx, fgX, fgY, pal, handlers, draggingNoteId = null, z = 1.0) {
  const nid = sanitizeId(note.id || `note${idx}`);
  const isOpen = Boolean(note.open);
  const isDragging = Boolean(draggingNoteId && note.id && draggingNoteId === note.id);
  const { title, bodyLines, hasText, tooltipBody } = extractNoteLines(note);

  const cardW = Math.max(64, 176 * z);
  const fTitle = Math.max(4, 11 * z);
  const lhTitle = `${Math.max(5.5, 15 * z).toFixed(2)}px`;
  const fBody = Math.max(3.5, 10 * z);
  const lhBody = `${Math.max(5, 14 * z).toFixed(2)}px`;
  const padX = Math.max(3, 9 * z);
  const padY = Math.max(2, 7 * z);

  const accentBar = isDragging
    ? pal.accent
    : isOpen
      ? pal.done
      : pal.voidRim;
  const borderCol = isDragging
    ? pal.accent
    : isOpen
      ? withAlpha(pal.done, "99")
      : withAlpha(pal.voidRim, "77");
  const bgCol = isDragging ? "#0f1628f2" : "#080c15e4";
  const titleCol = isDragging
    ? pal.titleActive
    : isOpen
      ? pal.doneHi
      : hasText
        ? pal.title
        : pal.dim;

  const tip = `${tooltipBody}\nclick: open · drag: move · right-click: menu`;

  let card = h_flex()
    .id(`orrery-note-card-${nid}`)
    .w(cardW)
    .bg(bgCol)
    .border_1()
    .border_color(borderCol)
    .overflow_hidden();

  if (!isDragging) {
    card = card.hover((s) =>
      s
        .bg("#0d1324f2")
        .border_color(isOpen ? pal.done : pal.accent)
    );
  }

  const content = v_flex()
    .flex_1()
    .min_w(0)
    .px(padX)
    .py(padY)
    .gap(Math.max(1, Math.round(3 * z)))
    .child(
      h_flex()
        .w_full()
        .gap(Math.max(2, Math.round(5 * z)))
        .items_center()
        .child(
          div()
            .flex_none()
            .font_family(MONO)
            .text_size(fBody)
            .line_height(lhTitle)
            .text_color(accentBar)
            .child(isOpen ? "◆" : "◇")
        )
        .child(
          div()
            .min_w(0)
            .font_family(MONO)
            .text_size(fTitle)
            .line_height(lhTitle)
            .when(hasText, (el) => el.font_bold())
            .text_color(titleCol)
            .truncate()
            .child(title)
        )
    )
    .when(bodyLines.length > 0 && z >= 0.45, (el) =>
      el
        .child(
          div()
            .w_full()
            .h(1)
            .bg(withAlpha(accentBar, "38"))
        )
        .children(
          bodyLines.map((ln, bIdx) =>
            div()
              .id(`orrery-note-ln-${nid}-${bIdx}`)
              .w_full()
              .font_family(MONO)
              .text_size(fBody)
              .line_height(lhBody)
              .text_color(pal.muted)
              .truncate()
              .child(ln)
          )
        )
    );

  card = card
    .child(
      div()
        .flex_none()
        .w(2)
        .bg(accentBar)
    )
    .child(content);

  let hit = div()
    .id(`orrery-note-hit-${nid}`)
    .bg(CLEAR);

  hit = isDragging ? hit.cursor_grabbing() : hit.cursor_grab().tooltip(tip);

  hit = hit
    .on_mouse_down("left", (e, cx) => {
      cx.stop_propagation();
      handlers?.onNoteMouseDown?.(note, e, cx);
    })
    .on_mouse_down("right", (e, cx) => {
      cx.stop_propagation();
      handlers?.onNoteRightClick?.(note, e, cx);
    })
    .child(card);

  const nx = Math.round((Number(note.x) || 0) * z + fgX);
  const ny = Math.round((Number(note.y) || 0) * z + fgY);

  return div()
    .id(`orrery-note-anchor-${nid}`)
    .absolute()
    .left(nx)
    .top(ny)
    .bg(CLEAR)
    .child(hit);
}

// --- Layer 5: True-Scaling Live-Snapshot World Windows (Suspended / Zoomed / Dragging Only) ---
// Rendered ONLY when a window is suspended (zoomed out, panning, or off-edge) or being dragged
// in world space — NEVER duplicated behind an already-live native overlay!

export function renderWorldWindowCard(win, pal, fgX, fgY, z, handlers, isDragging = false, platform = "linux") {
  const key = `${win.kind}-${sanitizeId(win.id)}`;
  const sx = (win.wx || 0) * z + fgX;
  const sy = (win.wy || 0) * z + fgY;
  const sw = Math.max(84, (win.width || 600) * z);
  const sh = Math.max(54, (win.height || 400) * z);

  // Match `buildFramedWindowLayout` (flush `5px` edge with reactive 1px outer border + `30/28px`
  // titlebar + `orrery.json` `"terminal_padding": [12, 10]`) PIXEL FOR PIXEL scaled linearly by `z`!
  const edge = 4 * z;
  const titleH = (win.kind === "terminal" ? 30 : 28) * z;
  const flushTitleH = edge + titleH;
  const padX = 10 * z;
  const padY = 12 * z;
  const innerW = Math.max(20, sw - 2);
  const gridLeft = edge + padX;
  const gridTop = flushTitleH + padY;
  const gridW = Math.max(16, sw - 2 - 2 * (edge + padX));
  const gridH = Math.max(12, sh - 2 - gridTop - (edge + padY));

  const titleFont = Math.max(3.5, 11 * z);
  const titleLH = `${Math.max(5, 15 * z).toFixed(2)}px`;
  const subFont = Math.max(3.5, 10 * z);

  const isTerm = win.kind === "terminal";
  const isNote = win.kind === "note";
  const isBlocked = isTerm && win.status === "blocked";
  const isWorking = isTerm && win.status === "working";
  const isDone = isTerm && win.status === "done";
  const isFocused = Boolean(win.focused);

  const statusCol = isBlocked
    ? pal.blocked
    : isWorking
      ? pal.working
      : isDone
        ? pal.done
        : isNote
          ? pal.done
          : isTerm
            ? pal.idle
            : pal.accent;

  const borderCol =
    isDragging
      ? pal.accent
      : isBlocked
        ? pal.blocked
        : isFocused
          ? pal.accent
          : isNote
            ? withAlpha(pal.done, "99")
            : withAlpha(pal.collarBorder, "EE");

  // Match real Herdr terminal background (`#080c16`) & flush titlebar (`#0c1220` / `#0e1526`)
  const bodyBg = isDragging ? "#0c1324f8" : "#080c16f8";
  const titleBg = isFocused || isDragging ? "#0c1220fa" : "#0e1526f6";
  const glyph = isTerm ? (isBlocked ? "!" : isWorking ? "*" : isDone ? "o" : "·") : win.glyph || "□";

  const tip = [
    win.title || "Window",
    win.subtitle || "",
    win.preview || "",
    isTerm
      ? `${z < 0.995 ? "click: zoom & focus" : "click: focus"} · drag: move in space · right-click: menu`
      : `${z < 0.995 ? "click: zoom & open" : "click: open"} · drag: move in space · right-click: menu`,
  ]
    .filter(Boolean)
    .join("\n");

  const titleBar = h_flex()
    .id(`orrery-wwin-bar-${key}`)
    .absolute()
    .left(0)
    .top(0)
    .w(innerW)
    .h(flushTitleH)
    .pt(edge)
    .px(Math.max(4, (edge + 8) * z))
    .gap(Math.max(2, 6 * z))
    .items_center()
    .justify_between()
    .bg(titleBg)
    .border_b_1()
    .border_color(isFocused ? withAlpha(pal.accent, "55") : withAlpha(pal.collarBorder, "CC"))
    .overflow_hidden()
    .child(
      h_flex()
        .flex_1()
        .min_w(0)
        .gap(Math.max(2, 5 * z))
        .items_center()
        .overflow_hidden()
        .child(
          div()
            .flex_none()
            .font_family(MONO)
            .text_size(titleFont)
            .line_height(titleLH)
            .font_bold()
            .text_color(statusCol)
            .child(glyph)
        )
        .when(Boolean(win.pinned), (el) =>
          el.child(
            div()
              .flex_none()
              .font_family(MONO)
              .text_size(subFont)
              .line_height(titleLH)
              .text_color(pal.accent)
              .child("★")
          )
        )
        .child(
          div()
            .min_w(0)
            .font_family(MONO)
            .text_size(titleFont)
            .line_height(titleLH)
            .font_bold()
            .text_color(isFocused || isDragging ? pal.titleActive : pal.title)
            .truncate()
            .child(win.title || "Window")
        )
        .when(z >= 0.42 && Boolean(win.subtitle), (el) =>
          el.child(
            div()
              .flex_none()
              .max_w(Math.max(48, 130 * z))
              .font_family(MONO)
              .text_size(subFont)
              .line_height(titleLH)
              .text_color(pal.branch)
              .truncate()
              .child(win.subtitle)
          )
        )
    )
    .when(z >= 0.42, (el) =>
      el.child(
        h_flex()
          .flex_none()
          .gap(Math.max(4, 14 * z))
          .pr(Math.max(2, 4 * z))
          .items_center()
          .child(
            div()
              .font_family(MONO)
              .text_size(subFont)
              .line_height(titleLH)
              .text_color(pal.dim)
              .child("─")
          )
          .when(isTerm, (mEl) =>
            mEl.child(
              div()
                .font_family(MONO)
                .text_size(subFont)
                .line_height(titleLH)
                .text_color(pal.dim)
                .child("□")
            )
          )
          .child(
            div()
              .font_family(MONO)
              .text_size(subFont)
              .line_height(titleLH)
              .text_color(pal.dim)
              .child("×")
          )
      )
    );

  // Coherent, spatially-stable absolute cell-grid terminal renderer:
  // Uses exact PTY `(cols, rows)` and absolute row positioning `top = idx * rowH` so Taffy
  // flexbox NEVER shrinks/displaces lines, rows NEVER double-space, and width scales 1:1!
  const baseFont = Number(win.baseTermFont) || 14.0;
  const sourceLines =
    Array.isArray(win.screenLines) && win.screenLines.length > 0
      ? win.screenLines
      : Array.isArray(win.lines) && win.lines.length > 0
        ? win.lines
        : [win.meta || "live terminal"];

  let longestLine = 0;
  for (let i = 0; i < sourceLines.length; i++) {
    const ln = sourceLines[i];
    if (typeof ln === "string" && ln.length > longestLine) longestLine = ln.length;
  }
  const ptyRows = Math.max(1, Number(win.ptyRows) || sourceLines.length);
  const ptyCols = isTerm
    ? Math.max(20, Number(win.ptyCols) || longestLine || 80)
    : Math.max(32, Math.min(88, longestLine || 54));

  // Never stretch rowH taller than true scaled cell height (`baseFont * 1.295 * z`),
  // and fit all ptyRows cleanly within gridH.
  const naturalRowH = baseFont * 1.295 * z;
  const rowH = Math.min(naturalRowH, gridH / ptyRows);
  const cellW = gridW / ptyCols;
  // JetBrains Mono advance width is ~0.602 * fontSize in GPUI text layout
  const fontByW = cellW / 0.602;
  const fontByH = rowH / 1.295;
  const termFont = Math.max(2.0, Math.min(baseFont * z, fontByW, fontByH));
  const termLH = `${Math.max(2.6, rowH).toFixed(2)}px`;

  const rowNodes = [];
  for (let idx = 0; idx < sourceLines.length; idx++) {
    const rawLine = sourceLines[idx];
    if (typeof rawLine !== "string" || rawLine.length === 0 || rawLine.trim().length === 0) {
      continue; // Empty rows occupy exact `rowH` via absolute positioning — zero wasted divs!
    }
    const trimmed = rawLine.trimStart();
    const lineColor =
      trimmed.startsWith(">") || trimmed.startsWith("$") || trimmed.startsWith("❯")
        ? pal.titleActive
        : trimmed.startsWith("●") || trimmed.startsWith("◆") || trimmed.startsWith("✓")
          ? pal.branch
          : trimmed.startsWith("!") || trimmed.startsWith("ERROR") || trimmed.startsWith("error")
            ? pal.blockedHi
            : trimmed.startsWith("─") || trimmed.startsWith("│") || trimmed.startsWith("○")
              ? pal.muted
              : pal.title;
    rowNodes.push(
      div()
        .id(`orrery-wwin-ln-${key}-${idx}`)
        .absolute()
        .left(0)
        .top(idx * rowH)
        .w(gridW)
        .h(rowH)
        .font_family(MONO)
        .text_size(termFont)
        .line_height(termLH)
        .text_color(lineColor)
        .whitespace_nowrap()
        .overflow_hidden()
        .child(rawLine)
    );
  }

  const body = div()
    .id(`orrery-wwin-body-${key}`)
    .absolute()
    .left(gridLeft)
    .top(gridTop)
    .w(gridW)
    .h(gridH)
    .overflow_hidden()
    .bg(bodyBg)
    .children(rowNodes);

  let card = div()
    .id(`orrery-wwin-${key}`)
    .absolute()
    .left(sx)
    .top(sy)
    .w(sw)
    .h(sh)
    .bg(bodyBg)
    .border_1()
    .border_color(borderCol)
    .overflow_hidden();

  if (!isDragging) {
    card = card
      .cursor_grab()
      .tooltip(tip)
      .hover((st) => st.border_color(pal.accent));
  } else {
    card = card.cursor_grabbing();
  }

  return card
    .on_mouse_down("left", (e, cx) => {
      cx.stop_propagation();
      handlers?.onWorldWindowMouseDown?.(win, e, cx);
    })
    .on_mouse_down("right", (e, cx) => {
      cx.stop_propagation();
      handlers?.onWorldWindowRightClick?.(win, e, cx);
    })
    .child(titleBar)
    .child(body);
}

