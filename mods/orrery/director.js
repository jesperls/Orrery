// Orrery Living Cosmic Simulation & Anomaly Director (`director.js`).
// Runs a real-time world-space physical ecosystem so the cosmos has genuine weight,
// persistence, variety, and cosmic-horror atmosphere without visual spam:
//   - Wandering Singularity : real gravitational well that bends trajectories, strips debris,
//                             devours asteroids/derelicts/monoliths, flares its accretion disk,
//                             emits shockwaves, and exhales corrupted shards when overcharged.
//   - Persistent Drifters   : tumbling basalt asteroids (5 variants), derelict vessels (4 variants),
//                             carved obsidian monoliths (3 variants), drifting void lanterns (2 variants),
//                             and slingshot comets (3 palettes) with real `(x, y, vx, vy)` physics,
//                             collisions, shattering, void corruption, planetoid slingshots, and
//                             click-to-shatter interactivity.
//   - Abyssal Leviathans    : 3 colossal articulated silhouettes undulating across the void, parting
//                             nearby debris in their wake and shuddering when clicked.
//   - Interactive Horrors   : 4 Void Eye forms that track drifters/cursor/blocked Spaces, corrupt
//                             bodies beneath their gaze, and flinch shut when hovered; 4 Rifts that
//                             tug debris, birth corrupted bodies & leave scars; edge Tendrils that
//                             recoil when hovered; Silent Eclipses; Astral Wraiths; Gravity Ghosts;
//                             Spore Veils; and Dying Stars.
//   - Completion Shockwaves : agent `working -> done` physically pushes drifters & heals void scars.
//   - Living Encounters     : extensible Encounter system (distant faction micro-skirmishes with
//                             real tracer fire & meteor streams) plus real meteor-to-landmark and
//                             planetoid perimeter shield-glint impacts — strictly backdrop-only.

import { COSMIC_LANDMARKS } from "./cosmos/palette.js";

function randRange(min, max) {
  return min + Math.random() * (max - min);
}

function randInt(min, max) {
  return Math.floor(randRange(min, max + 1));
}

function clamp01(t) {
  return t < 0 ? 0 : t > 1 ? 1 : t;
}

function easeInOut(t) {
  const x = clamp01(t);
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
}

function pickWeighted(entries) {
  let total = 0;
  for (const e of entries) total += Math.max(0, e.weight);
  if (total <= 0) return entries[0]?.value;
  let r = Math.random() * total;
  for (const e of entries) {
    r -= Math.max(0, e.weight);
    if (r <= 0) return e.value;
  }
  return entries[entries.length - 1]?.value;
}

function isClearOfPlanets(wx, wy, planetCenters, minClearance) {
  if (!Array.isArray(planetCenters) || planetCenters.length === 0) return true;
  for (const p of planetCenters) {
    if (!p) continue;
    const dx = wx - p.x;
    const dy = wy - p.y;
    const rx = Math.max(minClearance, (p.orbitRx || 150) + 52);
    const ry = Math.max(minClearance * 0.85, (p.orbitRy || 105) + 52);
    if ((dx * dx) / (rx * rx) + (dy * dy) / (ry * ry) < 1.0) {
      return false;
    }
  }
  return true;
}

function computeWorldBounds(vpW, vpH) {
  const w = Math.max(640, Math.round(vpW || 1600));
  const h = Math.max(420, Math.round(vpH || 1000));
  const halfSpanX = Math.round(Math.max(w * 2.8, (w / 0.3) * 0.85));
  const halfSpanY = Math.round(Math.max(h * 2.8, (h / 0.3) * 0.85));
  return {
    minX: Math.round(w * 0.5 - halfSpanX),
    maxX: Math.round(w * 0.5 + halfSpanX),
    minY: Math.round(h * 0.5 - halfSpanY),
    maxY: Math.round(h * 0.5 + halfSpanY),
  };
}

function isInsideOpenRect(wx, wy, openRects, pad = 28) {
  if (!Array.isArray(openRects) || openRects.length === 0) return false;
  for (const r of openRects) {
    if (!r) continue;
    if (wx >= r.x - pad && wx <= r.x + r.w + pad && wy >= r.y - pad && wy <= r.y + r.h + pad) {
      return true;
    }
  }
  return false;
}

function pickOpenSpot({
  vpW,
  vpH,
  camX,
  camY,
  z = 1.0,
  planetCenters = [],
  openRects = [],
  activeEvents = [],
  marginX = 110,
  marginTop = 80,
  marginBottom = 110,
  clearance = 165,
}) {
  const invZ = 1 / Math.max(0.25, z);
  const worldLeft = -camX * invZ;
  const worldTop = -camY * invZ;
  const worldW = vpW * invZ;
  const worldH = vpH * invZ;
  const bounds = computeWorldBounds(vpW, vpH);

  const minX = Math.max(bounds.minX + 120, worldLeft + marginX);
  const maxX = Math.min(bounds.maxX - 120, worldLeft + worldW - marginX);
  const minY = Math.max(bounds.minY + 120, worldTop + marginTop);
  const maxY = Math.min(bounds.maxY - 120, worldTop + worldH - marginBottom);

  const loX = Math.min(minX, maxX);
  const hiX = Math.max(minX, maxX);
  const loY = Math.min(minY, maxY);
  const hiY = Math.max(minY, maxY);

  let best = null;
  let bestScore = -1e9;

  for (let attempt = 0; attempt < 28; attempt++) {
    const x = Math.round(randRange(loX, hiX));
    const y = Math.round(randRange(loY, hiY));

    let minPlanetDist = Infinity;
    for (const p of planetCenters) {
      if (!p) continue;
      const d = Math.hypot(x - p.x, y - p.y);
      if (d < minPlanetDist) minPlanetDist = d;
    }

    let minEventDist = Infinity;
    for (const ev of activeEvents) {
      const ex = typeof ev.curX === "number" ? ev.curX : ev.x || 0;
      const ey = typeof ev.curY === "number" ? ev.curY : ev.y || 0;
      const d = Math.hypot(x - ex, y - ey);
      if (d < minEventDist) minEventDist = d;
    }

    const clearP = isClearOfPlanets(x, y, planetCenters, clearance);
    const hiddenBehindWin = isInsideOpenRect(x, y, openRects, 24);
    const score =
      Math.min(minPlanetDist, 420) * (clearP ? 1.5 : 0.4) +
      Math.min(minEventDist, 320) -
      (hiddenBehindWin ? 360 : 0);

    if (clearP && !hiddenBehindWin && minEventDist >= 170) {
      return { x, y };
    }
    if (score > bestScore) {
      bestScore = score;
      best = { x, y };
    }
  }

  return best || { x: Math.round((loX + hiX) / 2), y: Math.round((loY + hiY) / 2) };
}

function pickSingularityWaypoint({ vpW, vpH, camX, camY, z = 1.0, planetCenters = [], prev = null, blockedPlanet = null }) {
  const invZ = 1 / Math.max(0.25, z);
  const worldLeft = -camX * invZ;
  const worldTop = -camY * invZ;
  const worldW = vpW * invZ;
  const worldH = vpH * invZ;
  const bounds = computeWorldBounds(vpW, vpH);

  const minX = Math.max(bounds.minX + 180, worldLeft + Math.max(140, worldW * 0.1));
  const maxX = Math.min(bounds.maxX - 180, worldLeft + worldW - Math.max(140, worldW * 0.1));
  const minY = Math.max(bounds.minY + 160, worldTop + Math.max(90, worldH * 0.12));
  const maxY = Math.min(bounds.maxY - 160, worldTop + worldH - Math.max(130, worldH * 0.16));

  let best = null;
  let bestScore = -1e9;
  for (let i = 0; i < 24; i++) {
    const x = Math.round(randRange(Math.min(minX, maxX), Math.max(minX, maxX)));
    const y = Math.round(randRange(Math.min(minY, maxY), Math.max(minY, maxY)));
    if (prev && Math.hypot(x - prev.x, y - prev.y) < 190) continue;
    if (!isClearOfPlanets(x, y, planetCenters, 210)) continue;

    let minPlanet = Infinity;
    for (const p of planetCenters) {
      if (!p) continue;
      const d = Math.hypot(x - p.x, y - p.y);
      if (d < minPlanet) minPlanet = d;
    }

    // When a Space is blocked, the Singularity subtly prefers lurking in its wider neighborhood
    // (still strictly >= 210px clear!) so the cosmos feels aware of the distress.
    let score = Math.min(minPlanet, 520);
    if (blockedPlanet && typeof blockedPlanet.x === "number") {
      const distToBlocked = Math.hypot(x - blockedPlanet.x, y - blockedPlanet.y);
      score -= Math.abs(distToBlocked - 340) * 0.65;
    }

    if (score > bestScore) {
      bestScore = score;
      best = { x, y };
    }
  }

  return best || { x: Math.round(worldLeft + worldW * 0.76), y: Math.round(worldTop + worldH * 0.22) };
}

export function createCosmicDirector() {
  let seq = 1;
  let lastMajorKind = "";
  let lastLeviathanVariant = -1;
  let lastEncounterKind = "";
  let lastTickAt = 0;
  const events = [];
  const bodies = [];
  const scars = [];
  const encounters = [];
  const landmarkReact = {};
  let leviathan = null;
  let lastTickCtx = { vpW: 1600, vpH: 1000, camX: 0, camY: 0, z: 1.0, planetCenters: [], openRects: [], hasBlocked: false };

  const now0 = Date.now();
  let simNow = now0;
  // Balanced initial timers: serene opening, life awakens organically without clutter
  let nextMajorAt = now0 + randInt(7500, 13000);
  let nextAmbientAt = now0 + randInt(11000, 19000);
  let nextStarAt = now0 + randInt(10000, 18000);
  let nextCometAt = now0 + randInt(18000, 32000);
  let nextLeviathanAt = now0 + randInt(32000, 54000);
  let nextDrifterAt = now0 + randInt(8500, 15000);
  let nextEncounterAt = now0 + randInt(24000, 42000);

  // Wandering Singularity (heavy gravitational predator in pure world coordinates)
  let singularity = null;
  let nextBhMoveAt = now0 + randInt(18000, 28000);
  let bodiesSeeded = false;

  function addScar(kind, x, y, now, opts = {}) {
    if (typeof now === "number" && now > simNow) simNow = now;
    if (scars.length >= 6) scars.shift();
    scars.push({
      id: seq++,
      kind,
      x: Math.round(x),
      y: Math.round(y),
      createdAt: now,
      endsAt: now + (opts.durationMs || 2400),
      color: opts.color || "",
      variant: opts.variant ?? 0,
      maxRadius: opts.maxRadius || 120,
    });
  }

  function spawnShardBurst(x, y, count, now, opts = {}) {
    const n = Math.max(2, Math.min(4, count || 3));
    const corrupted = Boolean(opts.corrupted);
    const teal = Boolean(opts.teal);
    for (let i = 0; i < n; i++) {
      if (bodies.length >= 11) break;
      const angle = (Math.PI * 2 * i) / n + randRange(-0.45, 0.45);
      const speed = randRange(opts.minSpeed ?? 22, opts.maxSpeed ?? 52);
      const lifeMs = randInt(4000, 6800);
      bodies.push({
        id: seq++,
        kind: "shard",
        variant: teal ? 3 : randInt(0, 2),
        x: x + Math.cos(angle) * 12,
        y: y + Math.sin(angle) * 12,
        vx: Math.cos(angle) * speed + (opts.baseVx || 0) * 0.35,
        vy: Math.sin(angle) * speed + (opts.baseVy || 0) * 0.35,
        radius: 10,
        corrupted,
        trail: [],
        spawnedAt: now,
        endsAt: now + lifeMs,
        fadeInMs: 140,
        spinPeriod: randInt(480, 920),
      });
    }
  }

  function pickDrifterKind() {
    return pickWeighted([
      { value: "asteroid", weight: 4.4 },
      { value: "derelict", weight: 2.4 },
      { value: "monolith", weight: 1.8 },
      { value: "lantern", weight: 1.4 },
    ]);
  }

  function spawnDrifter(now, ctx, opts = {}) {
    const { vpW, vpH, camX, camY, z = 1.0, planetCenters = [] } = ctx;
    const invZ = 1 / Math.max(0.25, z);
    const worldLeft = -camX * invZ;
    const worldTop = -camY * invZ;
    const worldW = vpW * invZ;
    const worldH = vpH * invZ;

    const kind = opts.kind || pickDrifterKind();
    const variant =
      typeof opts.variant === "number"
        ? opts.variant
        : kind === "asteroid"
          ? randInt(0, 4)
          : kind === "derelict"
            ? randInt(0, 3)
            : kind === "monolith"
              ? randInt(0, 2)
              : randInt(0, 1);

    let x;
    let y;
    let vx;
    let vy;

    if (typeof opts.x === "number" && typeof opts.y === "number") {
      x = opts.x;
      y = opts.y;
      const ang = randRange(0, Math.PI * 2);
      const spd = randRange(18, 36);
      vx = typeof opts.vx === "number" ? opts.vx : Math.cos(ang) * spd;
      vy = typeof opts.vy === "number" ? opts.vy : Math.sin(ang) * spd;
    } else if (opts.inView) {
      const spot = pickOpenSpot({
        vpW,
        vpH,
        camX,
        camY,
        z,
        planetCenters,
        activeEvents: [...events, ...bodies],
        marginX: 85,
        marginTop: 72,
        marginBottom: 95,
        clearance: 165,
      });
      x = spot.x;
      y = spot.y;
      const ang = randRange(0, Math.PI * 2);
      const spd = kind === "derelict" || kind === "monolith" ? randRange(12, 20) : randRange(15, 26);
      vx = Math.cos(ang) * spd;
      vy = Math.sin(ang) * spd;
    } else {
      // Drift purposefully in from one of the 4 outer edges of the current view
      const edge = randInt(0, 3);
      if (edge === 0) {
        x = worldLeft - 68;
        y = worldTop + randRange(worldH * 0.12, worldH * 0.88);
        vx = randRange(14, 28);
        vy = randRange(-10, 10);
      } else if (edge === 1) {
        x = worldLeft + worldW + 68;
        y = worldTop + randRange(worldH * 0.12, worldH * 0.88);
        vx = -randRange(14, 28);
        vy = randRange(-10, 10);
      } else if (edge === 2) {
        x = worldLeft + randRange(worldW * 0.12, worldW * 0.88);
        y = worldTop - 60;
        vx = randRange(-12, 12);
        vy = randRange(13, 24);
      } else {
        x = worldLeft + randRange(worldW * 0.12, worldW * 0.88);
        y = worldTop + worldH + 60;
        vx = randRange(-12, 12);
        vy = -randRange(13, 24);
      }
    }

    const radius =
      kind === "derelict"
        ? 23
        : kind === "monolith"
          ? 21
          : kind === "lantern"
            ? 17
            : variant === 0
              ? 25
              : 19;

    bodies.push({
      id: seq++,
      kind,
      variant,
      x,
      y,
      vx,
      vy,
      radius,
      corrupted: Boolean(opts.corrupted),
      lastPulseAt: 0,
      trail: [],
      spawnedAt: now,
      endsAt: 0,
      fadeInMs: 800,
      spinPeriod: randInt(820, 1650),
    });
  }

  function spawnRogueComet(now, ctx) {
    const { vpW, vpH, camX, camY, z = 1.0 } = ctx;
    const invZ = 1 / Math.max(0.25, z);
    const worldLeft = -camX * invZ;
    const worldTop = -camY * invZ;
    const worldW = vpW * invZ;
    const worldH = vpH * invZ;
    const fromLeft = Math.random() < 0.52;
    const fromTop = Math.random() < 0.72;
    const x = fromLeft ? worldLeft - 60 : worldLeft + worldW + 60;
    const y = fromTop
      ? worldTop + randRange(worldH * 0.08, worldH * 0.48)
      : worldTop + randRange(worldH * 0.55, worldH * 0.88);
    const vx = (fromLeft ? 1 : -1) * randRange(145, 225);
    const vy = (fromTop ? 1 : -1) * randRange(34, 88);
    bodies.push({
      id: seq++,
      kind: "comet",
      // 0: warm gold star-comet, 1: icy blue comet, 2: cold eldritch-teal void comet
      variant: randInt(0, 2),
      x,
      y,
      vx,
      vy,
      radius: 14,
      corrupted: false,
      lastWakeAt: 0,
      trail: [],
      spawnedAt: now,
      endsAt: now + randInt(7500, 11500),
      fadeInMs: 220,
      spinPeriod: 240,
    });
  }

  function spawnLeviathan(now, ctx) {
    const { vpW, vpH, camX, camY, z = 1.0 } = ctx;
    const invZ = 1 / Math.max(0.25, z);
    const worldLeft = -camX * invZ;
    const worldTop = -camY * invZ;
    const worldW = vpW * invZ;
    const worldH = vpH * invZ;
    const fromLeft = Math.random() < 0.5;
    let variant = randInt(0, 2);
    if (variant === lastLeviathanVariant) variant = (variant + 1) % 3;
    lastLeviathanVariant = variant;

    const segCount = variant === 1 ? 7 : 5;
    const segSpacing = variant === 1 ? 46 : variant === 2 ? 64 : 56;
    const startX = fromLeft ? worldLeft - 280 : worldLeft + worldW + 280;
    const baseY = worldTop + randRange(worldH * 0.16, worldH * 0.82);
    const dir = fromLeft ? 1 : -1;
    const speed = variant === 2 ? randRange(32, 42) : variant === 1 ? randRange(44, 58) : randRange(38, 50);
    const travel = worldW + 660;
    const durationMs = Math.round((travel / speed) * 1000);
    const segments = [];
    for (let i = 0; i < segCount; i++) {
      segments.push({ x: startX - dir * i * segSpacing, y: baseY });
    }
    leviathan = {
      id: seq++,
      variant,
      dir,
      startX,
      baseY,
      speed,
      segCount,
      segSpacing,
      amp: variant === 1 ? randRange(34, 58) : variant === 2 ? randRange(16, 28) : randRange(24, 46),
      freq: variant === 1 ? randRange(0.0075, 0.011) : randRange(0.005, 0.0082),
      phase0: randRange(0, Math.PI * 2),
      shudderUntil: 0,
      spawnedAt: now,
      endsAt: now + durationMs,
      segments,
    };
  }

  function spawnEvent(kind, now, ctx) {
    const { vpW, vpH, camX, camY, z = 1.0, planetCenters, openRects = [], hasBlocked } = ctx;
    const invZ = 1 / Math.max(0.25, z);
    const worldLeft = -camX * invZ;
    const worldTop = -camY * invZ;
    const worldW = vpW * invZ;
    const worldH = vpH * invZ;
    const id = seq++;

    if (kind === "eye") {
      const spot = pickOpenSpot({
        vpW,
        vpH,
        camX,
        camY,
        z,
        planetCenters,
        openRects,
        activeEvents: events,
        marginX: 150,
        marginTop: 95,
        marginBottom: 120,
        clearance: 185,
      });

      const screenX = spot.x * z + camX;
      const screenY = spot.y * z + camY;
      const dirX = screenX > vpW * 0.62 ? -1 : screenX < vpW * 0.35 ? 1 : Math.random() < 0.5 ? 1 : -1;
      const dirY = screenY > vpH * 0.60 ? -1 : screenY < vpH * 0.35 ? 1 : Math.random() < 0.5 ? 1 : -1;
      const dx = Math.round(dirX * randRange(130, 240));
      const dy = Math.round(dirY * randRange(45, 110));

      // 0: Full 7-row Stalker, 1: Slit Watcher, 2: Tri-Pupil Seraphic Cluster, 3: Vertical Abyssal Lid
      const variant = pickWeighted([
        { value: 0, weight: 3.4 },
        { value: 1, weight: 2.5 },
        { value: 2, weight: 2.1 },
        { value: 3, weight: 2.0 },
      ]);
      const fadeInMs = hasBlocked ? 850 : 1200;
      const holdMs = randInt(hasBlocked ? 7500 : 8500, hasBlocked ? 11500 : 13500);
      const fadeOutMs = 1500;
      const totalMs = 160 + holdMs + fadeOutMs;

      events.push({
        id,
        kind: "eye",
        variant,
        x: spot.x,
        y: spot.y,
        curX: spot.x,
        curY: spot.y,
        dx,
        dy,
        gazeDir: "center",
        pendingGazeDir: "center",
        gazeReadyAt: now + 680,
        scared: false,
        flinchUntil: 0,
        phase: "spawn",
        spawnedAt: now,
        activeAt: now + 160,
        exitAt: now + 160 + holdMs,
        endsAt: now + totalMs,
        fadeInMs,
        moveMs: holdMs + fadeOutMs,
        fadeOutMs,
        peakOpacity: hasBlocked ? 0.96 : 0.90,
      });
      return;
    }

    if (kind === "tear") {
      const spot = pickOpenSpot({
        vpW,
        vpH,
        camX,
        camY,
        z,
        planetCenters,
        openRects,
        activeEvents: events,
        marginX: 110,
        marginTop: 80,
        marginBottom: 110,
        clearance: 170,
      });

      // 0: Vertical fissure, 1: Diagonal slash, 2: Void diamond, 3: Circular reality pinprick
      const variant = randInt(0, 3);
      const dx = Math.round(randRange(-24, 24));
      const dy = Math.round(randRange(-14, 14));
      const fadeInMs = 340;
      const holdMs = randInt(hasBlocked ? 5200 : 4600, hasBlocked ? 8000 : 7400);
      const fadeOutMs = 880;

      events.push({
        id,
        kind: "tear",
        variant,
        x: spot.x,
        y: spot.y,
        curX: spot.x,
        curY: spot.y,
        dx,
        dy,
        birthed: false,
        birthAt: now + Math.round(holdMs * 0.4),
        scared: false,
        phase: "spawn",
        spawnedAt: now,
        activeAt: now + 160,
        exitAt: now + 160 + holdMs,
        endsAt: now + 160 + holdMs + fadeOutMs,
        fadeInMs,
        moveMs: holdMs + fadeOutMs,
        fadeOutMs,
        peakOpacity: hasBlocked ? 0.98 : 0.92,
      });
      return;
    }

    if (kind === "tendril") {
      const edges = ["left", "right", "bottom", "top"];
      const edge = edges[randInt(0, edges.length - 1)];
      let x = 0;
      let y = 0;
      let dx = 0;
      let dy = 0;

      if (edge === "left") {
        x = Math.round(worldLeft - 110);
        y = Math.round(worldTop + randRange(worldH * 0.14, worldH * 0.72));
        dx = randInt(112, 152);
        dy = randInt(-18, 18);
      } else if (edge === "right") {
        x = Math.round(worldLeft + worldW + 20);
        y = Math.round(worldTop + randRange(worldH * 0.14, worldH * 0.74));
        dx = -randInt(118, 158);
        dy = randInt(-18, 18);
      } else if (edge === "bottom") {
        x = Math.round(worldLeft + randRange(worldW * 0.18, worldW * 0.86));
        y = Math.round(worldTop + worldH + 18);
        dx = randInt(-20, 20);
        dy = -randInt(100, 136);
      } else {
        x = Math.round(worldLeft + randRange(worldW * 0.14, worldW * 0.86));
        y = Math.round(worldTop - 105);
        dx = randInt(-20, 20);
        dy = randInt(98, 132);
      }

      const fadeInMs = 1900;
      const holdMs = randInt(6400, 9800);
      const fadeOutMs = 2100;

      events.push({
        id,
        kind: "tendril",
        variant: edge,
        style: Math.random() < 0.55 ? 0 : 1, // 0: sinuous lash, 1: thorny void root
        x,
        y,
        curX: x,
        curY: y,
        dx,
        dy,
        scared: false,
        phase: "spawn",
        spawnedAt: now,
        activeAt: now + 160,
        exitAt: now + 160 + holdMs,
        endsAt: now + 160 + holdMs + fadeOutMs,
        fadeInMs,
        moveMs: 2400,
        fadeOutMs,
        peakOpacity: hasBlocked ? 0.92 : 0.84,
      });
      return;
    }

    if (kind === "eclipse") {
      const spot = pickOpenSpot({
        vpW,
        vpH,
        camX,
        camY,
        z,
        planetCenters,
        openRects,
        activeEvents: events,
        marginX: 140,
        marginTop: 90,
        marginBottom: 120,
        clearance: 210,
      });
      const dx = Math.round((Math.random() < 0.5 ? 1 : -1) * randRange(54, 98));
      const dy = Math.round(randRange(-20, 20));
      const fadeInMs = 2600;
      const holdMs = randInt(11000, 15500);
      const fadeOutMs = 2800;
      events.push({
        id,
        kind: "eclipse",
        // 0: ember corona, 1: violet corona, 2: annular diamond-ring eclipse
        variant: randInt(0, 2),
        x: spot.x,
        y: spot.y,
        curX: spot.x,
        curY: spot.y,
        dx,
        dy,
        phase: "spawn",
        spawnedAt: now,
        activeAt: now + 180,
        exitAt: now + 180 + holdMs,
        endsAt: now + 180 + holdMs + fadeOutMs,
        fadeInMs,
        moveMs: holdMs + fadeOutMs,
        fadeOutMs,
        peakOpacity: 0.78,
      });
      return;
    }

    if (kind === "wraith") {
      const fromLeft = Math.random() < 0.5;
      const startX = Math.round(fromLeft ? worldLeft + worldW * randRange(0.06, 0.28) : worldLeft + worldW * randRange(0.72, 0.94));
      const startY = Math.round(worldTop + worldH * randRange(0.14, 0.84));
      const dx = Math.round((fromLeft ? 1 : -1) * randRange(240, 420));
      const dy = Math.round(randRange(-90, 90));
      const fadeInMs = 2200;
      const holdMs = randInt(9500, 14500);
      const fadeOutMs = 2400;
      events.push({
        id,
        kind: "wraith",
        // 0: veiled core, 1: shadow manta, 2: hollow astral bell, 3: distant choir halo
        variant: randInt(0, 3),
        x: startX,
        y: startY,
        curX: startX,
        curY: startY,
        dx,
        dy,
        phase: "spawn",
        spawnedAt: now,
        activeAt: now + 180,
        exitAt: now + 180 + holdMs,
        endsAt: now + 180 + holdMs + fadeOutMs,
        fadeInMs,
        moveMs: holdMs + fadeOutMs,
        fadeOutMs,
        peakOpacity: 0.68,
      });
      return;
    }

    if (kind === "phantom") {
      // Rotating non-Euclidean geometric Gravity Ghost — gently tugs shards, dissolves into dust on hover!
      const spot = pickOpenSpot({
        vpW,
        vpH,
        camX,
        camY,
        z,
        planetCenters,
        openRects,
        activeEvents: events,
        marginX: 140,
        marginTop: 90,
        marginBottom: 115,
        clearance: 185,
      });
      const dx = Math.round(randRange(-38, 38));
      const dy = Math.round(randRange(-26, 26));
      const fadeInMs = 1500;
      const holdMs = randInt(8000, 12500);
      const fadeOutMs = 1600;
      events.push({
        id,
        kind: "phantom",
        variant: randInt(0, 1), // 0: spinning octahedron, 1: nested impossible diamond
        x: spot.x,
        y: spot.y,
        curX: spot.x,
        curY: spot.y,
        dx,
        dy,
        scared: false,
        phase: "spawn",
        spawnedAt: now,
        activeAt: now + 160,
        exitAt: now + 160 + holdMs,
        endsAt: now + 160 + holdMs + fadeOutMs,
        fadeInMs,
        moveMs: holdMs + fadeOutMs,
        fadeOutMs,
        peakOpacity: 0.82,
      });
      return;
    }

    if (kind === "spore") {
      const spot = pickOpenSpot({
        vpW,
        vpH,
        camX,
        camY,
        z,
        planetCenters,
        openRects,
        activeEvents: events,
        marginX: 90,
        marginTop: 70,
        marginBottom: 90,
        clearance: 120,
      });
      const dx = Math.round(randRange(-75, 75));
      const dy = Math.round(randRange(28, 72));
      const fadeInMs = 2600;
      const holdMs = randInt(9000, 14000);
      const fadeOutMs = 2800;
      events.push({
        id,
        kind: "spore",
        variant: randInt(0, 1),
        x: spot.x,
        y: spot.y,
        curX: spot.x,
        curY: spot.y,
        dx,
        dy,
        phase: "spawn",
        spawnedAt: now,
        activeAt: now + 180,
        exitAt: now + 180 + holdMs,
        endsAt: now + 180 + holdMs + fadeOutMs,
        fadeInMs,
        moveMs: holdMs + fadeOutMs,
        fadeOutMs,
        peakOpacity: 0.42,
      });
      return;
    }

    if (kind === "starburst") {
      const spot = pickOpenSpot({
        vpW,
        vpH,
        camX,
        camY,
        z,
        planetCenters,
        openRects,
        activeEvents: events,
        marginX: 60,
        marginTop: 50,
        marginBottom: 70,
        clearance: 130,
      });
      const holdMs = randInt(2400, 4200);
      const fadeOutMs = 600;
      events.push({
        id,
        kind: "starburst",
        // 0: ember cross, 1: teal nova puff, 2: violet ring collapse, 3: twin spark
        variant: randInt(0, 3),
        x: spot.x,
        y: spot.y,
        curX: spot.x,
        curY: spot.y,
        dx: 0,
        dy: 0,
        phase: "spawn",
        spawnedAt: now,
        activeAt: now + 140,
        exitAt: now + 140 + holdMs,
        endsAt: now + 140 + holdMs + fadeOutMs,
        fadeInMs: 260,
        moveMs: holdMs,
        fadeOutMs,
        peakOpacity: 0.92,
      });
    }
  }

  // Interactive: hover directly over a Void Eye, Rift, Tendril, or Gravity Ghost -> startles/recoils it!
  function dismissEvent(evId, now = Date.now()) {
    const ev = events.find((e) => e.id === evId);
    if (!ev || ev.phase === "exit" || ev.scared) return false;
    if (ev.kind !== "eye" && ev.kind !== "tear" && ev.kind !== "tendril" && ev.kind !== "phantom") return false;
    if (typeof now === "number" && now > simNow) simNow = now;
    ev.scared = true;
    if (ev.kind === "eye") {
      // Brief 180ms wide flinch ("it knows you saw it"), then snaps shut into ash!
      ev.flinchUntil = now + 180;
      ev.phase = "exit";
      ev.exitAt = now + 180;
      ev.fadeOutMs = 460;
      ev.endsAt = now + 680;
    } else if (ev.kind === "tendril") {
      ev.phase = "exit";
      ev.exitAt = now;
      ev.fadeOutMs = 750;
      ev.endsAt = now + 780;
    } else if (ev.kind === "phantom") {
      // Gravity Ghost collapses into a crisp geometric rune-shatter + 2 drifting teal shards!
      ev.phase = "exit";
      ev.exitAt = now;
      ev.fadeOutMs = 420;
      ev.endsAt = now + 460;
      const px = ev.curX ?? ev.x;
      const py = ev.curY ?? ev.y;
      addScar("rune-shatter", px, py, now, { durationMs: 1150, variant: 0 });
      spawnShardBurst(px, py, 2, now, { teal: true, minSpeed: 28, maxSpeed: 64 });
    } else {
      ev.phase = "exit";
      ev.exitAt = now;
      ev.fadeOutMs = 420;
      ev.endsAt = now + 480;
      addScar("rift-scar", ev.curX ?? ev.x, ev.curY ?? ev.y, now, { durationMs: 15000 });
    }
    return true;
  }

  // Interactive: click physical drifting bodies — EVERY body type has its own bespoke reaction!
  function shatterBody(bodyId, now = Date.now()) {
    const idx = bodies.findIndex((b) => b.id === bodyId);
    if (idx < 0) return false;
    const b = bodies[idx];

    // Void Lantern / Ghost Probe: DOES NOT shatter! Ignites its beacon, boosts away from the Singularity & scares Eyes!
    if (b.kind === "lantern") {
      b.litUntil = now + 5200;
      b.corrupted = false;
      addScar("lantern-flare", b.x, b.y, now, { durationMs: 1250 });
      if (singularity) {
        const dx = b.x - singularity.curX;
        const dy = b.y - singularity.curY;
        const d = Math.max(1, Math.hypot(dx, dy));
        b.vx = (dx / d) * 44;
        b.vy = (dy / d) * 44;
      }
      // Startle any Void Eye lurking near the lit lantern!
      for (const ev of events) {
        if (ev.kind === "eye" && !ev.scared && Math.hypot((ev.curX ?? ev.x) - b.x, (ev.curY ?? ev.y) - b.y) < 340) {
          dismissEvent(ev.id, now);
        }
      }
      return true;
    }

    bodies.splice(idx, 1);

    if (b.kind === "monolith") {
      // Carved Monolith: splits with a sharp geometric rune-shatter, cleanses nearby bodies & scatters teal rune-shards!
      addScar("rune-shatter", b.x, b.y, now, { durationMs: 1250, variant: b.corrupted ? 1 : 0 });
      for (const other of bodies) {
        if (Math.hypot(other.x - b.x, other.y - b.y) < 280) {
          other.corrupted = false;
        }
      }
      spawnShardBurst(b.x, b.y, 4, now, {
        corrupted: b.corrupted,
        teal: !b.corrupted,
        baseVx: b.vx,
        baseVy: b.vy,
        minSpeed: 34,
        maxSpeed: 76,
      });
      return true;
    }

    if (b.kind === "derelict") {
      // Derelict Vessel: asymmetric hull-breach spark shower + 35% chance an intact rescue Ghost Probe escapes!
      addScar("hull-breach", b.x, b.y, now, { durationMs: 1300, variant: b.corrupted ? 1 : 0 });
      if (Math.random() < 0.35 && bodies.length < 9) {
        spawnDrifter(now, lastTickCtx, {
          kind: "lantern",
          variant: 1,
          x: b.x + randRange(-10, 10),
          y: b.y + randRange(-10, 10),
          vx: b.vx + randRange(-26, 26),
          vy: b.vy + randRange(-26, 26),
        });
      }
      spawnShardBurst(b.x, b.y, 3, now, {
        corrupted: b.corrupted,
        baseVx: b.vx,
        baseVy: b.vy,
        minSpeed: 30,
        maxSpeed: 72,
      });
      return true;
    }

    // Basalt Asteroid: crisp rocky fracture impact + spinning basalt shards
    addScar("impact", b.x, b.y, now, {
      durationMs: 980,
      variant: b.corrupted ? 1 : 0,
    });
    spawnShardBurst(b.x, b.y, b.kind === "shard" ? 2 : 4, now, {
      corrupted: b.corrupted,
      baseVx: b.vx,
      baseVy: b.vy,
      minSpeed: 32,
      maxSpeed: 76,
    });
    return true;
  }

  // Interactive: click the Wandering Singularity -> relativistic twin polar jets, eye snap, gravity yank & overcharge rift!
  function interactSingularity(now = Date.now()) {
    if (!singularity) return false;
    singularity.flareUntil = now + 2400;
    singularity.eyeUntil = now + 2200;
    singularity.charge = Math.min(1, (singularity.charge || 0) + 0.42);
    addScar("bh-jet", singularity.curX, singularity.curY, now, {
      durationMs: 1750,
      variant: singularity.charge >= 0.8 ? 1 : 0,
    });
    for (const b of bodies) {
      const dx = singularity.curX - b.x;
      const dy = singularity.curY - b.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 25 && dist < 600) {
        const pull = (1 - dist / 600) * 84;
        b.vx += (dx / dist) * pull;
        b.vy += (dy / dist) * pull;
      }
    }
    // Poking an already-charged Singularity tears space open or slingshots corrupted shards outward!
    if (singularity.charge >= 0.82) {
      singularity.charge = 0.2;
      spawnShardBurst(singularity.curX, singularity.curY, 3, now, {
        corrupted: true,
        minSpeed: 58,
        maxSpeed: 96,
      });
      if (!events.some((e) => e.kind === "tear")) {
        spawnEvent("tear", now, lastTickCtx);
      }
    }
    return true;
  }

  // Interactive: click the Abyssal Leviathan -> startles the beast with a speed-whip shudder & dark abyssal ink plume!
  function interactLeviathan(now = Date.now()) {
    if (!leviathan || !Array.isArray(leviathan.segments) || leviathan.segments.length === 0) return false;
    leviathan.shudderUntil = now + 2200;
    const head = leviathan.segments[0];
    addScar("abyss-ink", head.x - leviathan.dir * 26, head.y, now, {
      durationMs: 1850,
      variant: leviathan.variant ?? 0,
    });
    for (const b of bodies) {
      const dx = b.x - head.x;
      const dy = b.y - head.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 10 && dist < 360) {
        const push = (1 - dist / 360) * 74;
        b.vx += (dx / dist) * push;
        b.vy += (dy / dist) * push;
        if (dist < 180 && b.kind !== "comet") b.corrupted = true;
      }
    }
    return true;
  }

  // Interactive: click the Obelisk or any of the 6 Outer Dark Landmarks — EVERY ONE has its own bespoke effect!
  function resonateLandmark(landmarkIdOrX, wxOrY, wyOrNow, maybeNow) {
    let landmarkId = "obelisk";
    let wx = 0;
    let wy = 0;
    let now = Date.now();
    if (typeof landmarkIdOrX === "string") {
      landmarkId = landmarkIdOrX;
      wx = wxOrY;
      wy = wyOrNow;
      if (typeof maybeNow === "number") now = maybeNow;
    } else {
      wx = landmarkIdOrX;
      wy = wxOrY;
      if (typeof wyOrNow === "number") now = wyOrNow;
    }
    if (typeof wx !== "number" || typeof wy !== "number") return false;
    landmarkReact[landmarkId] = now + 2800;

    if (landmarkId === "leviathan-ruin") {
      // The Leviathan Ribcage -> pale bone-ash echo & summons a real Abyssal Leviathan from the dark!
      addScar("bone-echo", wx, wy, now, { durationMs: 2100 });
      if (!leviathan) {
        spawnLeviathan(now, lastTickCtx);
        nextLeviathanAt = now + randInt(48000, 74000);
      }
      return true;
    }

    if (landmarkId === "dyson") {
      // The Shattered Dyson Arc -> crackling golden arc-weld & slingshots a golden Star-Comet out of the core!
      addScar("dyson-arc", wx, wy, now, { durationMs: 1850 });
      if (!bodies.some((b) => b.kind === "comet")) {
        const ang = randRange(Math.PI * 0.65, Math.PI * 1.15);
        bodies.push({
          id: seq++,
          kind: "comet",
          variant: 0,
          x: wx,
          y: wy,
          vx: Math.cos(ang) * randRange(165, 225),
          vy: Math.sin(ang) * randRange(165, 225),
          radius: 14,
          corrupted: false,
          lastWakeAt: 0,
          trail: [],
          spawnedAt: now,
          endsAt: now + 9500,
          fadeInMs: 160,
          spinPeriod: 220,
        });
      }
      return true;
    }

    if (landmarkId === "array") {
      // The Silent Array -> directional horizontal chevron radio broadcast that banishes any watching Void Eye!
      addScar("radio-ping", wx, wy - 28, now, { durationMs: 1950 });
      for (const ev of events) {
        if (ev.kind === "eye" && !ev.scared) dismissEvent(ev.id, now);
      }
      return true;
    }

    if (landmarkId === "astrolabe") {
      // The Drowned Astrolabe -> rotating geometric star alignment + nudges nearby bodies into smooth orbital curves!
      addScar("astro-align", wx, wy, now, { durationMs: 2100 });
      for (const b of bodies) {
        const dx = b.x - wx;
        const dy = b.y - wy;
        const dist = Math.hypot(dx, dy);
        if (dist > 16 && dist < 520) {
          const tx = -dy / dist;
          const ty = dx / dist;
          b.vx = b.vx * 0.55 + tx * 36;
          b.vy = b.vy * 0.55 + ty * 36;
        }
      }
      return true;
    }

    if (landmarkId === "gate") {
      // The Weeping Gate -> vertical static veil breach & births a real Void entity out of the archway!
      addScar("gate-breach", wx, wy, now, { durationMs: 1950 });
      const roll = Math.random();
      if (roll < 0.48 && bodies.length < 10) {
        spawnDrifter(now, lastTickCtx, {
          kind: "monolith",
          corrupted: Math.random() < 0.4,
          x: wx,
          y: wy + 16,
          vx: randRange(-26, 26),
          vy: randRange(22, 42),
        });
      } else if (!events.some((e) => e.kind === "wraith")) {
        spawnEvent("wraith", now, lastTickCtx);
      } else if (!events.some((e) => e.kind === "phantom")) {
        spawnEvent("phantom", now, lastTickCtx);
      }
      return true;
    }

    if (landmarkId === "ark") {
      // The Derelict Ark -> gold ASCII morse SOS flare + releases a surviving Brass Void Lantern from its bay!
      addScar("ark-sos", wx, wy - 36, now, { durationMs: 2600 });
      if (bodies.length < 10) {
        spawnDrifter(now, lastTickCtx, {
          kind: "lantern",
          variant: 0,
          x: wx - 24,
          y: wy + 12,
          vx: -randRange(26, 44),
          vy: randRange(-14, 14),
        });
      }
      return true;
    }

    // Default ("obelisk"): vertical eldritch rune-pillar beam + cleanses nearby corruption & closes void scars!
    addScar("obelisk-beam", wx, wy - 20, now, { durationMs: 1950 });
    for (const b of bodies) {
      const dx = b.x - wx;
      const dy = b.y - wy;
      const dist = Math.hypot(dx, dy);
      if (dist > 10 && dist < 440) {
        const push = (1 - dist / 440) * 58;
        b.vx += (dx / dist) * push;
        b.vy += (dy / dist) * push;
        b.corrupted = false;
      }
    }
    for (let i = scars.length - 1; i >= 0; i--) {
      if (scars[i].kind === "rift-scar" && Math.hypot(scars[i].x - wx, scars[i].y - wy) < 420) {
        scars.splice(i, 1);
      }
    }
    return true;
  }

  // Reactive: agent `working -> done` emits a teal shockwave that pushes drifters & heals nearby void scars
  function triggerDoneRipple(wx, wy, now = Date.now()) {
    if (typeof wx !== "number" || typeof wy !== "number" || !Number.isFinite(wx) || !Number.isFinite(wy)) {
      return false;
    }
    addScar("done-ripple", wx, wy, now, { durationMs: 1750 });
    for (const b of bodies) {
      const dx = b.x - wx;
      const dy = b.y - wy;
      const dist = Math.hypot(dx, dy);
      if (dist > 8 && dist < 380) {
        const push = (1 - dist / 380) * 58;
        b.vx += (dx / dist) * push;
        b.vy += (dy / dist) * push;
        if (dist < 220) b.corrupted = false;
      }
    }
    for (let i = scars.length - 1; i >= 0; i--) {
      const sc = scars[i];
      if (sc.kind === "rift-scar" && Math.hypot(sc.x - wx, sc.y - wy) < 340) {
        scars.splice(i, 1);
      }
    }
    return true;
  }

  function spawnEncounter(kind, now, ctx) {
    const { vpW, vpH, camX, camY, z = 1.0, planetCenters = [], openRects = [] } = ctx;
    const invZ = 1 / Math.max(0.25, z);
    const worldLeft = -camX * invZ;
    const worldTop = -camY * invZ;
    const worldW = vpW * invZ;
    const worldH = vpH * invZ;

    if (kind === "meteor-stream") {
      // 2–3 small fast tumbling meteors streaking across an open lane (can hit derelicts, asteroids, or landmarks!)
      const fromLeft = Math.random() < 0.5;
      const startX = fromLeft ? worldLeft - 50 : worldLeft + worldW + 50;
      const startY = worldTop + randRange(worldH * 0.14, worldH * 0.78);
      const baseVx = (fromLeft ? 1 : -1) * randRange(58, 86);
      const baseVy = randRange(-26, 26);
      const count = randInt(2, 3);
      for (let i = 0; i < count; i++) {
        if (bodies.length >= 10) break;
        bodies.push({
          id: seq++,
          kind: "asteroid",
          variant: randInt(1, 4),
          x: startX - (fromLeft ? 1 : -1) * i * randRange(52, 84),
          y: startY + randRange(-42, 42),
          vx: baseVx + randRange(-8, 8),
          vy: baseVy + randRange(-8, 8),
          radius: 17,
          corrupted: false,
          lastPulseAt: 0,
          trail: [],
          spawnedAt: now,
          endsAt: now + randInt(14000, 20000),
          fadeInMs: 360,
          spinPeriod: randInt(520, 860),
        });
      }
      return true;
    }

    if (kind === "skirmish") {
      // Distant micro-skirmish: 1–2 Orbital Patrol craft vs. 1–2 Void Raiders circling & trading tracer fire
      const spot = pickOpenSpot({
        vpW,
        vpH,
        camX,
        camY,
        z,
        planetCenters,
        openRects,
        activeEvents: events,
        marginX: 160,
        marginTop: 110,
        marginBottom: 130,
        clearance: 210,
      });
      const encId = seq++;
      const durationMs = randInt(13500, 19500);
      const ships = [
        {
          id: seq++,
          faction: "patrol",
          x: spot.x - 68,
          y: spot.y - 24,
          vx: 38,
          vy: 14,
          hp: 3,
          dead: false,
          hitUntil: 0,
          nextFireAt: now + randInt(900, 1600),
          trail: [],
        },
        {
          id: seq++,
          faction: "void",
          x: spot.x + 68,
          y: spot.y + 24,
          vx: -38,
          vy: -14,
          hp: 3,
          dead: false,
          hitUntil: 0,
          nextFireAt: now + randInt(1100, 1900),
          trail: [],
        },
      ];
      if (Math.random() < 0.45) {
        const extraFaction = Math.random() < 0.5 ? "patrol" : "void";
        ships.push({
          id: seq++,
          faction: extraFaction,
          x: spot.x + (extraFaction === "void" ? 86 : -86),
          y: spot.y - 44,
          vx: extraFaction === "void" ? -32 : 32,
          vy: 18,
          hp: 2,
          dead: false,
          hitUntil: 0,
          nextFireAt: now + randInt(1400, 2300),
          trail: [],
        });
      }
      encounters.push({
        id: encId,
        kind: "skirmish",
        cx: spot.x,
        cy: spot.y,
        ships,
        bolts: [],
        spawnedAt: now,
        endsAt: now + durationMs,
      });
      return true;
    }

    return false;
  }

  function tickEncounters(now, dt, planetCenters) {
    let anyChanged = false;
    for (let eIdx = encounters.length - 1; eIdx >= 0; eIdx--) {
      const enc = encounters[eIdx];
      if (!enc || now >= enc.endsAt) {
        encounters.splice(eIdx, 1);
        anyChanged = true;
        continue;
      }

      const alivePatrol = enc.ships.filter((s) => !s.dead && s.faction === "patrol");
      const aliveVoid = enc.ships.filter((s) => !s.dead && s.faction === "void");
      const disengaged = alivePatrol.length === 0 || aliveVoid.length === 0;
      if (disengaged && enc.endsAt - now > 2200) {
        enc.endsAt = now + 2200;
      }

      // Move craft in tight banking dogfight arcs around `enc.cx, enc.cy` (or break away when over)
      for (const ship of enc.ships) {
        if (ship.dead) continue;
        const enemies = ship.faction === "patrol" ? aliveVoid : alivePatrol;
        const target = enemies[0] || null;
        if (target && !disengaged) {
          const dx = target.x - ship.x;
          const dy = target.y - ship.y;
          const dist = Math.max(1, Math.hypot(dx, dy));
          // Orbit/bank around opponent at ~75–115px range
          const desiredDist = 92;
          const radial = dist > desiredDist ? 1 : -0.7;
          const swirlSign = ship.faction === "patrol" ? 1 : -1;
          const ax = ((dx / dist) * radial * 52 - (dy / dist) * swirlSign * 64);
          const ay = ((dy / dist) * radial * 52 + (dx / dist) * swirlSign * 64);
          ship.vx += ax * dt;
          ship.vy += ay * dt;

          // Keep skirmish gently anchored near its open patch of sky
          const cxDx = enc.cx - ship.x;
          const cxDy = enc.cy - ship.y;
          const cxDist = Math.hypot(cxDx, cxDy);
          if (cxDist > 160) {
            ship.vx += (cxDx / cxDist) * 44 * dt;
            ship.vy += (cxDy / cxDist) * 44 * dt;
          }

          // Sparse directional tracer fire (max 4 bolts at once to stay subtle)
          if (now >= ship.nextFireAt && dist < 240 && enc.bolts.length < 4) {
            ship.nextFireAt = now + randInt(1200, 2200);
            const boltSpd = 210;
            const spread = randRange(-0.14, 0.14);
            const ang = Math.atan2(dy, dx) + spread;
            enc.bolts.push({
              id: seq++,
              faction: ship.faction,
              x: ship.x + Math.cos(ang) * 14,
              y: ship.y + Math.sin(ang) * 14,
              vx: Math.cos(ang) * boltSpd,
              vy: Math.sin(ang) * boltSpd,
              endsAt: now + 1250,
            });
            anyChanged = true;
          }
        }

        // Deflect away from any Space planetoid so skirmishes never intrude on user workspaces
        for (const p of planetCenters) {
          if (!p) continue;
          const dxP = ship.x - p.x;
          const dyP = ship.y - p.y;
          const distP = Math.hypot(dxP, dyP);
          const safeR = Math.max(175, (p.orbitRx || 150) + 48);
          if (distP > 1 && distP < safeR) {
            ship.vx += (dxP / distP) * 120 * dt;
            ship.vy += (dyP / distP) * 120 * dt;
          }
        }

        const spd = Math.hypot(ship.vx, ship.vy);
        const maxSpd = disengaged ? 78 : 54;
        if (spd > maxSpd) {
          ship.vx = (ship.vx / spd) * maxSpd;
          ship.vy = (ship.vy / spd) * maxSpd;
        }
        ship.x += ship.vx * dt;
        ship.y += ship.vy * dt;

        const lastPt = ship.trail[ship.trail.length - 1];
        if (!lastPt || Math.hypot(ship.x - lastPt.x, ship.y - lastPt.y) >= 16) {
          ship.trail.push({ x: Math.round(ship.x), y: Math.round(ship.y) });
          if (ship.trail.length > 4) ship.trail.shift();
        }
        anyChanged = true;
      }

      // Advance bolts and resolve hits on enemy craft or passing asteroids
      for (let bIdx = enc.bolts.length - 1; bIdx >= 0; bIdx--) {
        const bolt = enc.bolts[bIdx];
        if (!bolt || now >= bolt.endsAt) {
          enc.bolts.splice(bIdx, 1);
          anyChanged = true;
          continue;
        }
        bolt.x += bolt.vx * dt;
        bolt.y += bolt.vy * dt;
        anyChanged = true;

        let hit = false;
        for (const ship of enc.ships) {
          if (ship.dead || ship.faction === bolt.faction) continue;
          if (Math.hypot(ship.x - bolt.x, ship.y - bolt.y) < 16) {
            hit = true;
            ship.hp -= 1;
            ship.hitUntil = now + 220;
            addScar("skirmish-hit", ship.x, ship.y, now, {
              durationMs: 420,
              variant: bolt.faction === "void" ? 1 : 0,
            });
            if (ship.hp <= 0) {
              ship.dead = true;
              addScar("hull-breach", ship.x, ship.y, now, {
                durationMs: 1100,
                variant: ship.faction === "void" ? 1 : 0,
              });
              spawnShardBurst(ship.x, ship.y, 2, now, {
                corrupted: ship.faction === "void",
                teal: ship.faction === "patrol",
                baseVx: ship.vx,
                baseVy: ship.vy,
                minSpeed: 24,
                maxSpeed: 54,
              });
            }
            break;
          }
        }
        if (hit) {
          enc.bolts.splice(bIdx, 1);
        }
      }
    }
    return anyChanged;
  }

  function tick(
    now,
    {
      vpW = 1440,
      vpH = 900,
      camX = 0,
      camY = 0,
      zoom = 1.0,
      planetCenters = [],
      openRects = [],
      hasBlocked = false,
      pointerWorld = null,
      blockedPlanet = null,
    } = {}
  ) {
    let changed = false;
    simNow = now;
    const dt = lastTickAt > 0 ? Math.min(0.16, Math.max(0.01, (now - lastTickAt) / 1000)) : 0.05;
    lastTickAt = now;
    const z = typeof zoom === "number" && zoom > 0 ? zoom : 1.0;
    lastTickCtx = { vpW, vpH, camX, camY, z, planetCenters, openRects, hasBlocked };
    const invZ = 1 / Math.max(0.25, z);
    const worldLeft = -camX * invZ;
    const worldTop = -camY * invZ;
    const worldW = vpW * invZ;
    const worldH = vpH * invZ;

    // 1. Initialize or smoothly advance the Wandering Singularity
    if (!singularity) {
      const safeW = Math.max(640, vpW || 1440);
      const safeH = Math.max(420, vpH || 900);
      const startX = Math.round(safeW * 0.76);
      const startY = Math.round(safeH * 0.24);
      singularity = {
        fromX: startX,
        fromY: startY,
        toX: startX,
        toY: startY,
        curX: startX,
        curY: startY,
        startedAt: now,
        moveMs: 18000,
        charge: 0,
        flareUntil: 0,
        eyeUntil: 0,
        devouredCount: 0,
      };
      changed = true;
    } else {
      const t = clamp01((now - singularity.startedAt) / Math.max(1, singularity.moveMs));
      const e = easeInOut(t);
      const nx = singularity.fromX + (singularity.toX - singularity.fromX) * e;
      const ny = singularity.fromY + (singularity.toY - singularity.fromY) * e;
      if (Math.hypot(nx - singularity.curX, ny - singularity.curY) >= 0.01) {
        singularity.curX = nx;
        singularity.curY = ny;
        changed = true;
      }
      if (singularity.charge > 0) {
        singularity.charge = Math.max(0, singularity.charge - dt * 0.038);
      }

      if (now >= nextBhMoveAt) {
        const target = pickSingularityWaypoint({
          vpW,
          vpH,
          camX,
          camY,
          z,
          planetCenters,
          prev: { x: singularity.curX, y: singularity.curY },
          blockedPlanet,
        });
        singularity = {
          ...singularity,
          fromX: singularity.curX,
          fromY: singularity.curY,
          toX: target.x,
          toY: target.y,
          startedAt: now,
          moveMs: hasBlocked ? 13000 : randInt(16000, 23000),
        };
        nextBhMoveAt = now + randInt(hasBlocked ? 16000 : 21000, hasBlocked ? 25000 : 32000);
        changed = true;
      }
    }

    // 2. Seed 3 varied persistent bodies at startup (asteroid + derelict + monolith/lantern)
    if (!bodiesSeeded) {
      bodiesSeeded = true;
      const ctx = { vpW, vpH, camX, camY, z, planetCenters };
      spawnDrifter(now, ctx, { inView: true, kind: "asteroid" });
      spawnDrifter(now, ctx, { inView: true, kind: "derelict" });
      spawnDrifter(now, ctx, { inView: true, kind: Math.random() < 0.55 ? "monolith" : "lantern" });
      changed = true;
    }

    // 3. Simulate persistent physical bodies: gravity, planetoid slingshot, anomaly interaction & consumption
    const bhX = singularity.curX;
    const bhY = singularity.curY;
    const bhGravity = hasBlocked ? 7200 : 5200;

    for (let i = bodies.length - 1; i >= 0; i--) {
      const b = bodies[i];
      if (b.endsAt && now >= b.endsAt) {
        bodies.splice(i, 1);
        changed = true;
        continue;
      }

      // 3a. Gravitational pull & spiral torque from the Wandering Singularity
      const dxBh = bhX - b.x;
      const dyBh = bhY - b.y;
      const distBh = Math.hypot(dxBh, dyBh);
      if (distBh < 46) {
        // DEVOURED BY THE SINGULARITY! Accretion flare + shockwave (+ gravitic exhale when overcharged!)
        bodies.splice(i, 1);
        const wasMonolith = b.kind === "monolith";
        singularity.charge = Math.min(1, (singularity.charge || 0) + (wasMonolith ? 0.55 : 0.42));
        singularity.flareUntil = now + 2200;
        singularity.devouredCount = (singularity.devouredCount || 0) + 1;
        if (wasMonolith || b.kind === "derelict" || Math.random() < 0.45) {
          singularity.eyeUntil = now + 1500;
        }
        addScar(wasMonolith ? "rune-shatter" : "bh-jet", bhX, bhY, now, {
          durationMs: 1650,
          variant: 1,
        });
        // Overcharged gravitic exhale: ejects a corrupted shard outward along a tangent
        if (singularity.charge >= 0.85) {
          singularity.charge = 0.25;
          singularity.eyeUntil = now + 1900;
          spawnShardBurst(bhX, bhY, 2, now, {
            corrupted: true,
            minSpeed: 54,
            maxSpeed: 88,
          });
        }
        changed = true;
        continue;
      } else if (distBh < 660) {
        const clampedD = Math.max(55, distBh);
        const accel = bhGravity / (clampedD * clampedD + 1650);
        const nx = dxBh / distBh;
        const ny = dyBh / distBh;
        // Tangential swirl so drifters and comets visibly curve/spiral before falling in or slingshotting!
        b.vx += (nx * accel - ny * accel * 0.26) * dt * 15;
        b.vy += (ny * accel + nx * accel * 0.26) * dt * 15;
        if (distBh < 185 && b.kind !== "comet") {
          b.corrupted = true;
        }
      }

      // 3b. Orbital deflection / slingshot around Space planetoids so bodies interact gracefully with your Spaces!
      for (const p of planetCenters) {
        if (!p) continue;
        const dxP = b.x - p.x;
        const dyP = b.y - p.y;
        const distP = Math.hypot(dxP, dyP);
        const safeR = Math.max(150, (p.orbitRx || 150) + 28);
        if (distP > 1 && distP < safeR) {
          const nx = dxP / distP;
          const ny = dyP / distP;
          const push = ((safeR - distP) / safeR) * 95;
          // Lanterns & comets curve tangentially around planetoids like a gravitational slingshot
          const swirl = b.kind === "lantern" ? 36 : b.kind === "comet" ? 24 : 12;
          b.vx += (nx * push - ny * swirl) * dt;
          b.vy += (ny * push + nx * swirl) * dt;
          // Monoliths emit a quiet geometric rune glint when grazing a Space planetoid
          if (b.kind === "monolith" && now - (b.lastPulseAt || 0) > 6500) {
            b.lastPulseAt = now;
            addScar("rune-shatter", b.x, b.y, now, { durationMs: 1100, variant: 0 });
          }
          // Comets leave a tiny glittering stardust wake when grazing a Space
          if (b.kind === "comet" && now - (b.lastWakeAt || 0) > 2800) {
            b.lastWakeAt = now;
            addScar("dust-wake", b.x, b.y, now, { durationMs: 1100 });
          }
          // Fast asteroids glancing off a Space's orbital perimeter spark a subtle shield glint
          if (b.kind === "asteroid" && Math.hypot(b.vx, b.vy) > 38 && now - (b.lastGlintAt || 0) > 4500) {
            b.lastGlintAt = now;
            addScar("shield-glint", b.x, b.y, now, { durationMs: 750, variant: 0 });
          }
        }
      }

      // 3b-ii. Real meteor / comet impacts against ancient Outer Dark Landmarks & Obelisk!
      if (b.kind === "asteroid" || b.kind === "comet") {
        let hitLandmark = false;
        for (const lm of COSMIC_LANDMARKS) {
          const distLm = Math.hypot(b.x - lm.x, b.y - lm.y);
          if (distLm < lm.radius) {
            hitLandmark = true;
            landmarkReact[lm.id] = now + 1800;
            addScar(lm.id === "obelisk" || lm.id === "astrolabe" ? "rune-shatter" : "impact", b.x, b.y, now, {
              durationMs: 1050,
              variant: b.corrupted ? 1 : 0,
            });
            spawnShardBurst(b.x, b.y, 3, now, {
              corrupted: b.corrupted,
              teal: lm.id === "obelisk",
              baseVx: -b.vx * 0.3,
              baseVy: -b.vy * 0.3,
              minSpeed: 28,
              maxSpeed: 64,
            });
            break;
          }
        }
        if (hitLandmark) {
          bodies.splice(i, 1);
          changed = true;
          continue;
        }
      }

      // 3c. Anomaly-to-body interactions:
      //   - Void Eyes corrupt bodies passing under their gaze
      //   - Spacetime Tears tug & corrupt passing bodies
      //   - Gravity Ghosts gently orbit-pull passing shards & drifters
      for (const ev of events) {
        if (ev.phase !== "active") continue;
        const ex = ev.curX ?? ev.x;
        const ey = ev.curY ?? ev.y;
        const dxE = ex - b.x;
        const dyE = ey - b.y;
        const dEv = Math.hypot(dxE, dyE);
        if (ev.kind === "eye" && !ev.scared && dEv < 140 && b.kind !== "comet") {
          b.corrupted = true;
        } else if (ev.kind === "tear" && !ev.scared && dEv < 190) {
          if (dEv > 18) {
            const tug = (1 - dEv / 190) * 32;
            b.vx += (dxE / dEv) * tug * dt;
            b.vy += (dyE / dEv) * tug * dt;
          }
          if (dEv < 135 && b.kind !== "comet") b.corrupted = true;
        } else if (ev.kind === "phantom" && !ev.scared && dEv < 210 && dEv > 16) {
          const pull = (1 - dEv / 210) * 26;
          b.vx += ((dxE / dEv) * pull - (dyE / dEv) * pull * 0.45) * dt;
          b.vy += ((dyE / dEv) * pull + (dxE / dEv) * pull * 0.45) * dt;
        }
      }

      // 3d. Abyssal Leviathan physical wake: gently parts & corrupts nearby drifters as it swims past!
      if (leviathan && Array.isArray(leviathan.segments) && leviathan.segments.length > 0) {
        const head = leviathan.segments[0];
        const dxL = b.x - head.x;
        const dyL = b.y - head.y;
        const distL = Math.hypot(dxL, dyL);
        if (distL > 4 && distL < 145) {
          const wakePush = ((145 - distL) / 145) * 78;
          b.vx += (dxL / distL) * wakePush * dt;
          b.vy += (dyL / distL) * wakePush * dt;
          if (distL < 85 && b.kind !== "comet") b.corrupted = true;
        }
      }

      // Soft speed cap & velocity damping
      const maxSpd = b.kind === "comet" ? 235 : b.kind === "shard" ? 88 : 62;
      const spd = Math.hypot(b.vx, b.vy);
      if (spd > maxSpd) {
        b.vx = (b.vx / spd) * maxSpd;
        b.vy = (b.vy / spd) * maxSpd;
      }
      if (b.kind === "shard") {
        b.vx *= Math.pow(0.92, dt);
        b.vy *= Math.pow(0.92, dt);
      }

      // Record world-space curved dust trail for comets & fast spiraling drifters
      if (b.kind === "comet" || (distBh < 240 && spd > 34)) {
        const lastPt = b.trail[b.trail.length - 1];
        if (!lastPt || Math.hypot(b.x - lastPt.x, b.y - lastPt.y) >= (b.kind === "comet" ? 15 : 22)) {
          b.trail.push({ x: Math.round(b.x), y: Math.round(b.y) });
          const maxTrail = b.kind === "comet" ? 8 : 4;
          if (b.trail.length > maxTrail) b.trail.shift();
        }
      } else if (b.trail.length > 0) {
        b.trail.shift();
      }

      const nextX = b.x + b.vx * dt;
      const nextY = b.y + b.vy * dt;
      if (Math.hypot(nextX - b.x, nextY - b.y) >= 0.01) {
        b.x = nextX;
        b.y = nextY;
        changed = true;
      }

      // Cull bodies that drifted far outside the active viewport neighborhood
      const cullPad = Math.max(worldW, worldH) * 0.85 + 320;
      if (
        b.x < worldLeft - cullPad ||
        b.x > worldLeft + worldW + cullPad ||
        b.y < worldTop - cullPad ||
        b.y > worldTop + worldH + cullPad
      ) {
        bodies.splice(i, 1);
        changed = true;
      }
    }

    // 3e. Real body-to-body collisions (including streaking comets smashing into asteroids/derelicts!)
    const shatteredIds = new Set();
    for (let i = 0; i < bodies.length; i++) {
      const a = bodies[i];
      if (!a || a.kind === "shard" || shatteredIds.has(a.id)) continue;
      for (let j = i + 1; j < bodies.length; j++) {
        const b = bodies[j];
        if (!b || b.kind === "shard" || shatteredIds.has(b.id)) continue;
        if (a.kind === "comet" && b.kind === "comet") continue;
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        if (dist < (a.radius || 20) + (b.radius || 20) - 4) {
          shatteredIds.add(a.id);
          shatteredIds.add(b.id);
          const mx = (a.x + b.x) * 0.5;
          const my = (a.y + b.y) * 0.5;
          const teal = a.kind === "monolith" || b.kind === "monolith" || a.kind === "lantern" || b.kind === "lantern";
          const hasDerelict = a.kind === "derelict" || b.kind === "derelict";
          addScar(teal ? "rune-shatter" : hasDerelict ? "hull-breach" : "impact", mx, my, now, {
            durationMs: teal || hasDerelict ? 1250 : 950,
            variant: a.corrupted || b.corrupted ? 1 : 0,
          });
          spawnShardBurst(mx, my, 4, now, {
            corrupted: a.corrupted || b.corrupted,
            teal: teal && !(a.corrupted || b.corrupted),
            baseVx: (a.vx + b.vx) * 0.5,
            baseVy: (a.vy + b.vy) * 0.5,
          });
          changed = true;
          break;
        }
      }
    }
    if (shatteredIds.size > 0) {
      for (let i = bodies.length - 1; i >= 0; i--) {
        if (shatteredIds.has(bodies[i].id)) bodies.splice(i, 1);
      }
    }

    // Maintain 3 calm persistent drifting bodies so interactions & Singularity catches happen organically!
    const solidCount = bodies.filter(
      (b) => b.kind === "asteroid" || b.kind === "derelict" || b.kind === "monolith" || b.kind === "lantern"
    ).length;
    if (solidCount < 3 && now >= nextDrifterAt) {
      spawnDrifter(now, { vpW, vpH, camX, camY, z, planetCenters, openRects });
      nextDrifterAt = now + randInt(9000, 16000);
      changed = true;
    }

    // Slingshot comet curving through the Singularity's gravity well
    if (now >= nextCometAt) {
      if (!bodies.some((b) => b.kind === "comet")) {
        spawnRogueComet(now, { vpW, vpH, camX, camY, z });
        changed = true;
      }
      nextCometAt = now + randInt(24000, 42000);
    }

    // 3f. Advance & spawn living-cosmos Encounters (micro-skirmishes & meteor streams — max 1 at a time)
    if (tickEncounters(now, dt, planetCenters)) {
      changed = true;
    }
    if (encounters.length === 0 && !leviathan && now >= nextEncounterAt) {
      const nextKind = lastEncounterKind === "skirmish" ? "meteor-stream" : Math.random() < 0.58 ? "skirmish" : "meteor-stream";
      if (spawnEncounter(nextKind, now, { vpW, vpH, camX, camY, z, planetCenters, openRects })) {
        lastEncounterKind = nextKind;
        changed = true;
      }
      nextEncounterAt = now + randInt(34000, 58000);
    }

    // 4. Advance Abyssal Leviathan (3 colossal articulated species — smoothly accelerates when startled!)
    if (leviathan) {
      if (now >= leviathan.endsAt) {
        leviathan = null;
        changed = true;
      } else {
        const startled = now < (leviathan.shudderUntil || 0);
        const speedMul = startled ? 1.55 : 1.0;
        const shudderAmp = startled ? 1.48 : 1.0;
        const prevHeadX =
          typeof leviathan.headX === "number"
            ? leviathan.headX
            : leviathan.startX + leviathan.dir * leviathan.speed * ((now - leviathan.spawnedAt) / 1000);
        const headX = prevHeadX + leviathan.dir * leviathan.speed * speedMul * dt;
        leviathan.headX = headX;
        const segCount = leviathan.segCount || 5;
        const segSpacing = leviathan.segSpacing || 56;
        const nextSegs = [];
        for (let s = 0; s < segCount; s++) {
          const sx = headX - leviathan.dir * s * segSpacing;
          const sy = leviathan.baseY + Math.sin(sx * leviathan.freq + leviathan.phase0) * leviathan.amp * shudderAmp;
          nextSegs.push({ x: sx, y: sy });
        }
        leviathan.segments = nextSegs;
        changed = true;
      }
    } else if (now >= nextLeviathanAt) {
      spawnLeviathan(now, { vpW, vpH, camX, camY, z });
      nextLeviathanAt = now + randInt(44000, 72000);
      changed = true;
    }

    // 5. Prune finished scars / active interaction effects (keep animating smoothly while any are alive!)
    for (let i = scars.length - 1; i >= 0; i--) {
      if (now >= scars[i].endsAt) {
        scars.splice(i, 1);
        changed = true;
      }
    }
    if (scars.length > 0) {
      changed = true;
    }
    for (const k of Object.keys(landmarkReact)) {
      if (now >= landmarkReact[k]) {
        delete landmarkReact[k];
        changed = true;
      }
    }

    // 6. Advance existing anomalies, rift births, void scars & predatory Void Eye gaze!
    for (let i = events.length - 1; i >= 0; i--) {
      const ev = events[i];
      if (now >= ev.endsAt) {
        if (ev.kind === "tear" && !ev.scared) {
          addScar("rift-scar", ev.curX ?? ev.x, ev.curY ?? ev.y, now, { durationMs: 15000 });
        }
        events.splice(i, 1);
        changed = true;
        continue;
      }
      if (ev.phase === "spawn" && now >= ev.activeAt) {
        ev.phase = "active";
        changed = true;
      } else if (ev.phase === "active" && now >= ev.exitAt) {
        ev.phase = "exit";
        changed = true;
      }

      // Spacetime Tear births a corrupted drifting asteroid or monolith if space isn't crowded
      if (ev.kind === "tear" && ev.phase === "active" && !ev.birthed && now >= (ev.birthAt || 0)) {
        ev.birthed = true;
        if (solidCount < 5) {
          spawnDrifter(now, { vpW, vpH, camX, camY, z, planetCenters }, {
            kind: Math.random() < 0.35 ? "monolith" : "asteroid",
            corrupted: true,
            x: ev.curX ?? ev.x,
            y: ev.curY ?? ev.y,
          });
          changed = true;
        }
      }

      if (ev.dx || ev.dy) {
        let p = 0;
        if (ev.kind === "tendril") {
          if (ev.phase === "exit") {
            p = 1 - easeInOut((now - ev.exitAt) / Math.max(1, ev.fadeOutMs));
          } else if (now > ev.activeAt) {
            p = easeInOut((now - ev.activeAt) / Math.max(1, ev.moveMs));
          }
        } else if (now > ev.activeAt) {
          const raw = clamp01((now - ev.activeAt) / Math.max(1, ev.moveMs));
          p = ev.kind === "tear" || ev.kind === "eclipse" || ev.kind === "wraith" || ev.kind === "spore" ? raw : easeInOut(raw);
        }
        const nx = ev.x + (ev.dx || 0) * p;
        const ny = ev.y + (ev.dy || 0) * p;
        if (Math.hypot(nx - (ev.curX ?? ev.x), ny - (ev.curY ?? ev.y)) >= 0.01) {
          ev.curX = nx;
          ev.curY = ny;
          changed = true;
        }
      }

      // Predatory Void Eye tracks nearest passing drifter/comet, blocked Space, or user cursor with uneasy lag
      if (ev.kind === "eye" && ev.phase === "active" && !ev.scared) {
        const ex = ev.curX ?? ev.x;
        const ey = ev.curY ?? ev.y;
        let nearestBody = null;
        let nearestD = 340;
        for (const b of bodies) {
          const d = Math.hypot(b.x - ex, b.y - ey);
          if (d < nearestD) {
            nearestD = d;
            nearestBody = b;
          }
        }
        const focusTarget = blockedPlanet || nearestBody || pointerWorld;
        if (focusTarget && typeof focusTarget.x === "number") {
          const deltaX = focusTarget.x - ex;
          const desired = deltaX < -70 ? "left" : deltaX > 70 ? "right" : "center";
          if (desired !== ev.pendingGazeDir) {
            ev.pendingGazeDir = desired;
            ev.gazeReadyAt = now + randInt(420, 820);
          } else if (ev.gazeDir !== desired && now >= (ev.gazeReadyAt || 0)) {
            ev.gazeDir = desired;
            changed = true;
          }
        }
      }
    }

    // 7. Spawn balanced deep-space major anomalies (max 1–2 non-duplicate major events, serene rhythm)
    const majorKinds = new Set(["eye", "tear", "tendril", "eclipse", "phantom"]);
    const majorActive = events.filter((e) => majorKinds.has(e.kind));
    const maxMajor = leviathan || encounters.length > 0 ? 1 : 2;
    if (now >= nextMajorAt) {
      if (majorActive.length < maxMajor) {
        const activeKinds = new Set(majorActive.map((e) => e.kind));
        const pool = [
          { value: "eye", weight: activeKinds.has("eye") ? 0 : lastMajorKind === "eye" ? 0.8 : 2.8 },
          { value: "tear", weight: activeKinds.has("tear") ? 0 : lastMajorKind === "tear" ? 0.8 : 2.4 },
          { value: "tendril", weight: activeKinds.has("tendril") ? 0 : lastMajorKind === "tendril" ? 0.7 : 1.7 },
          { value: "phantom", weight: activeKinds.has("phantom") ? 0 : lastMajorKind === "phantom" ? 0.6 : 1.6 },
          { value: "eclipse", weight: activeKinds.has("eclipse") ? 0 : lastMajorKind === "eclipse" ? 0.4 : 1.2 },
        ].filter((item) => item.weight > 0);

        if (pool.length > 0) {
          const chosen = pickWeighted(pool);
          lastMajorKind = chosen;
          spawnEvent(chosen, now, { vpW, vpH, camX, camY, z, planetCenters, openRects, hasBlocked });
          changed = true;
        }
      }
      nextMajorAt = now + randInt(hasBlocked ? 9500 : 13000, hasBlocked ? 16000 : 22000);
    }

    // 8. Quiet ambient drifters (Astral Wraiths & Spore Veils — max 1 at a time for serene depth)
    const ambientActive = events.filter((e) => e.kind === "wraith" || e.kind === "spore");
    if (now >= nextAmbientAt) {
      if (ambientActive.length < 1) {
        const chosen = Math.random() < 0.65 ? "wraith" : "spore";
        spawnEvent(chosen, now, { vpW, vpH, camX, camY, z, planetCenters, openRects, hasBlocked });
        changed = true;
      }
      nextAmbientAt = now + randInt(18000, 32000);
    }

    // 9. Dying star / nova collapses
    const starActive = events.filter((e) => e.kind === "starburst");
    if (now >= nextStarAt) {
      if (starActive.length < 1) {
        spawnEvent("starburst", now, { vpW, vpH, camX, camY, z, planetCenters, openRects, hasBlocked });
        changed = true;
      }
      nextStarAt = now + randInt(hasBlocked ? 10500 : 13500, hasBlocked ? 18000 : 24000);
    }

    return changed;
  }

  // Tells the adaptive scheduler in `main.js` when fast-moving visuals benefit from ~30fps vs ~15fps
  function needsHighFps(now = simNow) {
    if (encounters.length > 0) return true;
    if (leviathan && now < (leviathan.shudderUntil || 0)) return true;
    for (const b of bodies) {
      if (b.kind === "comet" || b.kind === "shard") return true;
    }
    for (const sc of scars) {
      if (sc.kind !== "rift-scar" && now < sc.endsAt) return true;
    }
    return false;
  }

  function getState() {
    // Direct read-only view for renderCosmos (avoids cloning objects on every frame)
    return {
      simNow,
      singularity,
      bodies,
      leviathan,
      scars,
      landmarkReact,
      events,
      encounters,
    };
  }

  return {
    tick,
    needsHighFps,
    dismissEvent,
    shatterBody,
    interactSingularity,
    interactLeviathan,
    resonateLandmark,
    triggerDoneRipple,
    getState,
  };
}
