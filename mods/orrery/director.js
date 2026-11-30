// Orrery Living Cosmic Simulation & Anomaly Director (`director.js`).
// Runs a lightweight, real-time world-space physical ecosystem so the cosmos has genuine
// weight, persistence, and dread — NOT just isolated fading sprites:
//   - Wandering Singularity : real gravitational well that bends trajectories, strips debris,
//                             devours asteroids/derelicts, flares its accretion disk & emits shockwaves.
//   - Persistent Drifters   : tumbling basalt asteroids, monolith shards, derelict vessels, and
//                             slingshot comets with real `(x, y, vx, vy)` physics, collisions,
//                             shattering, void corruption, and click-to-shatter interactivity.
//   - Abyssal Leviathan     : rare colossal 5-segment articulated silhouette undulating across the void.
//   - Interactive Horrors   : Void Eyes that track drifters/cursor/blocked Spaces and flinch shut
//                             when hovered; Rifts that birth corrupted shards & leave lingering scars.
//   - Completion Shockwaves : agent `working -> done` physically pushes drifters & clears void scars.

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

function pickOpenSpot({
  vpW,
  vpH,
  camX,
  camY,
  z = 1.0,
  planetCenters = [],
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
  let bestScore = -1;

  for (let attempt = 0; attempt < 26; attempt++) {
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
    const score = Math.min(minPlanetDist, 420) * (clearP ? 1.5 : 0.4) + Math.min(minEventDist, 320);

    if (clearP && minEventDist >= 170) {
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
  let lastTickAt = 0;
  const events = [];
  const bodies = [];
  const scars = [];
  let leviathan = null;

  const now0 = Date.now();
  let nextMajorAt = now0 + randInt(12000, 20000);
  let nextStarAt = now0 + randInt(14000, 24000);
  let nextCometAt = now0 + randInt(38000, 72000);
  let nextLeviathanAt = now0 + randInt(58000, 105000);
  let nextDrifterAt = now0 + randInt(16000, 28000);

  // Wandering Singularity (heavy gravitational predator in pure world coordinates)
  let singularity = null;
  let nextBhMoveAt = now0 + randInt(24000, 36000);
  let bodiesSeeded = false;

  function addScar(kind, x, y, now, opts = {}) {
    if (scars.length >= 4) scars.shift();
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
    const n = Math.max(2, Math.min(3, count || 3));
    const corrupted = Boolean(opts.corrupted);
    for (let i = 0; i < n; i++) {
      if (bodies.length >= 8) break;
      const angle = (Math.PI * 2 * i) / n + randRange(-0.45, 0.45);
      const speed = randRange(opts.minSpeed ?? 16, opts.maxSpeed ?? 38);
      const lifeMs = randInt(3800, 6200);
      bodies.push({
        id: seq++,
        kind: "shard",
        variant: randInt(0, 2),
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
        spinPeriod: randInt(520, 980),
      });
    }
  }

  function spawnDrifter(now, ctx, opts = {}) {
    const { vpW, vpH, camX, camY, z = 1.0, planetCenters = [] } = ctx;
    const invZ = 1 / Math.max(0.25, z);
    const worldLeft = -camX * invZ;
    const worldTop = -camY * invZ;
    const worldW = vpW * invZ;
    const worldH = vpH * invZ;

    const kind = opts.kind || (Math.random() < 0.24 ? "derelict" : "asteroid");
    const variant = kind === "derelict" ? randInt(0, 1) : randInt(0, 2);
    let x;
    let y;
    let vx;
    let vy;

    if (typeof opts.x === "number" && typeof opts.y === "number") {
      x = opts.x;
      y = opts.y;
      const ang = randRange(0, Math.PI * 2);
      const spd = randRange(16, 36);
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
        marginX: 80,
        marginTop: 70,
        marginBottom: 90,
        clearance: 165,
      });
      x = spot.x;
      y = spot.y;
      const ang = randRange(0, Math.PI * 2);
      const spd = kind === "derelict" ? randRange(6, 11) : randRange(8, 15);
      vx = Math.cos(ang) * spd;
      vy = Math.sin(ang) * spd;
    } else {
      // Drift in slowly and heavily from one of the 4 outer edges of the current view
      const edge = randInt(0, 3);
      if (edge === 0) {
        x = worldLeft - 70;
        y = worldTop + randRange(worldH * 0.12, worldH * 0.88);
        vx = randRange(8, 16);
        vy = randRange(-7, 7);
      } else if (edge === 1) {
        x = worldLeft + worldW + 70;
        y = worldTop + randRange(worldH * 0.12, worldH * 0.88);
        vx = -randRange(8, 16);
        vy = randRange(-7, 7);
      } else if (edge === 2) {
        x = worldLeft + randRange(worldW * 0.12, worldW * 0.88);
        y = worldTop - 60;
        vx = randRange(-9, 9);
        vy = randRange(7, 14);
      } else {
        x = worldLeft + randRange(worldW * 0.12, worldW * 0.88);
        y = worldTop + worldH + 60;
        vx = randRange(-9, 9);
        vy = -randRange(7, 14);
      }
    }

    bodies.push({
      id: seq++,
      kind,
      variant,
      x,
      y,
      vx,
      vy,
      radius: kind === "derelict" ? 22 : variant === 0 ? 25 : 19,
      corrupted: Boolean(opts.corrupted),
      trail: [],
      spawnedAt: now,
      endsAt: 0,
      fadeInMs: 900,
      spinPeriod: randInt(950, 1750),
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
    const x = fromLeft ? worldLeft - 60 : worldLeft + worldW + 60;
    const y = worldTop + randRange(worldH * 0.08, worldH * 0.45);
    const vx = (fromLeft ? 1 : -1) * randRange(135, 205);
    const vy = randRange(36, 86);
    bodies.push({
      id: seq++,
      kind: "comet",
      variant: fromLeft ? 0 : 1,
      x,
      y,
      vx,
      vy,
      radius: 14,
      corrupted: false,
      trail: [],
      spawnedAt: now,
      endsAt: now + randInt(7000, 11000),
      fadeInMs: 250,
      spinPeriod: 260,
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
    const startX = fromLeft ? worldLeft - 260 : worldLeft + worldW + 260;
    const baseY = worldTop + randRange(worldH * 0.16, worldH * 0.82);
    const dir = fromLeft ? 1 : -1;
    const speed = randRange(30, 42);
    const travel = worldW + 620;
    const durationMs = Math.round((travel / speed) * 1000);
    const segCount = 5;
    const segSpacing = 56;
    const segments = [];
    for (let i = 0; i < segCount; i++) {
      segments.push({ x: startX - dir * i * segSpacing, y: baseY });
    }
    leviathan = {
      id: seq++,
      dir,
      startX,
      baseY,
      speed,
      amp: randRange(24, 48),
      freq: randRange(0.0055, 0.0085),
      phase0: randRange(0, Math.PI * 2),
      spawnedAt: now,
      endsAt: now + durationMs,
      segments,
    };
  }

  function spawnEvent(kind, now, ctx) {
    const { vpW, vpH, camX, camY, z = 1.0, planetCenters, hasBlocked } = ctx;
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

      const variant = Math.random() < 0.68 ? 0 : 1;
      const fadeInMs = hasBlocked ? 900 : 1250;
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
        gazeReadyAt: now + 700,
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
        activeEvents: events,
        marginX: 110,
        marginTop: 80,
        marginBottom: 110,
        clearance: 170,
      });

      const variant = randInt(0, 2);
      const dx = Math.round(randRange(-22, 22));
      const dy = Math.round(randRange(-14, 14));
      const fadeInMs = 340;
      const holdMs = randInt(hasBlocked ? 4800 : 4400, hasBlocked ? 7600 : 7200);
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
        birthAt: now + Math.round(holdMs * 0.42),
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
        dx = randInt(108, 148);
        dy = randInt(-18, 18);
      } else if (edge === "right") {
        x = Math.round(worldLeft + worldW + 20);
        y = Math.round(worldTop + randRange(worldH * 0.14, worldH * 0.74));
        dx = -randInt(115, 155);
        dy = randInt(-18, 18);
      } else if (edge === "bottom") {
        x = Math.round(worldLeft + randRange(worldW * 0.18, worldW * 0.86));
        y = Math.round(worldTop + worldH + 18);
        dx = randInt(-20, 20);
        dy = -randInt(98, 132);
      } else {
        x = Math.round(worldLeft + randRange(worldW * 0.14, worldW * 0.86));
        y = Math.round(worldTop - 105);
        dx = randInt(-20, 20);
        dy = randInt(96, 128);
      }

      const fadeInMs = 2100;
      const holdMs = randInt(6000, 9400);
      const fadeOutMs = 2200;

      events.push({
        id,
        kind: "tendril",
        variant: edge,
        x,
        y,
        curX: x,
        curY: y,
        dx,
        dy,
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
        activeEvents: events,
        marginX: 140,
        marginTop: 90,
        marginBottom: 120,
        clearance: 210,
      });
      const dx = Math.round((Math.random() < 0.5 ? 1 : -1) * randRange(52, 92));
      const dy = Math.round(randRange(-18, 18));
      const fadeInMs = 2800;
      const holdMs = randInt(11000, 15000);
      const fadeOutMs = 3000;
      events.push({
        id,
        kind: "eclipse",
        variant: Math.random() < 0.5 ? 0 : 1,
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
        peakOpacity: 0.72,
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
        variant: randInt(0, 2),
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

  // Interactive: hover directly over a Void Eye or Rift -> catches it watching!
  function dismissEvent(evId, now = Date.now()) {
    const ev = events.find((e) => e.id === evId);
    if (!ev || ev.phase === "exit" || ev.scared) return false;
    if (ev.kind !== "eye" && ev.kind !== "tear") return false;
    ev.scared = true;
    if (ev.kind === "eye") {
      // Brief 180ms wide flinch ("it knows you saw it"), then snaps shut into ash!
      ev.flinchUntil = now + 180;
      ev.phase = "exit";
      ev.exitAt = now + 180;
      ev.fadeOutMs = 460;
      ev.endsAt = now + 680;
    } else {
      ev.phase = "exit";
      ev.exitAt = now;
      ev.fadeOutMs = 420;
      ev.endsAt = now + 480;
      addScar("rift-scar", ev.curX ?? ev.x, ev.curY ?? ev.y, now, { durationMs: 14000 });
    }
    return true;
  }

  // Interactive: click any drifting asteroid or derelict -> shatters it into flying ASCII shards!
  function shatterBody(bodyId, now = Date.now()) {
    const idx = bodies.findIndex((b) => b.id === bodyId);
    if (idx < 0) return false;
    const b = bodies[idx];
    bodies.splice(idx, 1);
    addScar("impact", b.x, b.y, now, { durationMs: 900, variant: b.corrupted ? 1 : 0 });
    spawnShardBurst(b.x, b.y, b.kind === "shard" ? 2 : 4, now, {
      corrupted: b.corrupted,
      baseVx: b.vx,
      baseVy: b.vy,
      minSpeed: 32,
      maxSpeed: 76,
    });
    return true;
  }

  // Interactive: click the Wandering Singularity -> gravitational pulse yanks drifters & flashes hidden eye!
  function interactSingularity(now = Date.now()) {
    if (!singularity) return false;
    singularity.flareUntil = now + 1800;
    singularity.eyeUntil = now + 1600;
    singularity.charge = Math.min(1, (singularity.charge || 0) + 0.35);
    addScar("shockwave", singularity.curX, singularity.curY, now, {
      durationMs: 1450,
      variant: 1, // crimson/ember gravity pulse
    });
    // Yank all nearby drifters sharply toward the event horizon
    for (const b of bodies) {
      const dx = singularity.curX - b.x;
      const dy = singularity.curY - b.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 25 && dist < 560) {
        const pull = (1 - dist / 560) * 65;
        b.vx += (dx / dist) * pull;
        b.vy += (dy / dist) * pull;
      }
    }
    return true;
  }

  // Interactive: click an Obelisk / Ancient Landmark -> emits cold eldritch teal resonance wave
  function resonateLandmark(wx, wy, now = Date.now()) {
    if (typeof wx !== "number" || typeof wy !== "number") return false;
    addScar("resonance", wx, wy, now, { durationMs: 1650 });
    for (const b of bodies) {
      const dx = b.x - wx;
      const dy = b.y - wy;
      const dist = Math.hypot(dx, dy);
      if (dist > 10 && dist < 380) {
        const push = (1 - dist / 380) * 48;
        b.vx += (dx / dist) * push;
        b.vy += (dy / dist) * push;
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
    // Physically push nearby drifting debris & clear nearby void scars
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

  function tick(
    now,
    {
      vpW = 1440,
      vpH = 900,
      camX = 0,
      camY = 0,
      zoom = 1.0,
      planetCenters = [],
      hasBlocked = false,
      pointerWorld = null,
      blockedPlanet = null,
    } = {}
  ) {
    let changed = false;
    const dt = lastTickAt > 0 ? Math.min(0.28, Math.max(0.02, (now - lastTickAt) / 1000)) : 0.14;
    lastTickAt = now;
    const z = typeof zoom === "number" && zoom > 0 ? zoom : 1.0;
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
        moveMs: 20000,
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
      if (Math.hypot(nx - singularity.curX, ny - singularity.curY) >= 0.35) {
        singularity.curX = nx;
        singularity.curY = ny;
        changed = true;
      }
      if (singularity.charge > 0) {
        singularity.charge = Math.max(0, singularity.charge - dt * 0.045);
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
          moveMs: hasBlocked ? 14000 : randInt(18000, 26000),
        };
        nextBhMoveAt = now + randInt(hasBlocked ? 18000 : 24000, hasBlocked ? 28000 : 38000);
        changed = true;
      }
    }

    // 2. Seed just 2 heavy, slow drifting bodies (1 asteroid + 1 derelict) so space stays vast & quiet
    if (!bodiesSeeded) {
      bodiesSeeded = true;
      const ctx = { vpW, vpH, camX, camY, z, planetCenters };
      spawnDrifter(now, ctx, { inView: true, kind: "asteroid" });
      spawnDrifter(now, ctx, { inView: true, kind: "derelict" });
      changed = true;
    }

    // 3. Simulate persistent physical bodies: slow ominous gravity, deflection, corruption & consumption
    const bhX = singularity.curX;
    const bhY = singularity.curY;
    const bhGravity = hasBlocked ? 5400 : 3800;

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
      if (distBh < 44) {
        // DEVOURED BY THE SINGULARITY! Accretion flare + gravitational shockwave + ember sparks
        bodies.splice(i, 1);
        singularity.charge = Math.min(1, (singularity.charge || 0) + 0.45);
        singularity.flareUntil = now + 2100;
        singularity.devouredCount = (singularity.devouredCount || 0) + 1;
        if (b.kind === "derelict" || Math.random() < 0.35) {
          singularity.eyeUntil = now + 1250;
        }
        addScar("shockwave", bhX, bhY, now, { durationMs: 1450, variant: 1 });
        changed = true;
        continue;
      } else if (distBh < 620) {
        const clampedD = Math.max(55, distBh);
        const accel = bhGravity / (clampedD * clampedD + 1800);
        const nx = dxBh / distBh;
        const ny = dyBh / distBh;
        // Slight tangential swirl so bodies visibly curve/spiral before falling in
        b.vx += (nx * accel - ny * accel * 0.24) * dt * 14;
        b.vy += (ny * accel + nx * accel * 0.24) * dt * 14;
        if (distBh < 175 && b.kind !== "comet") {
          b.corrupted = true;
        }
      }

      // 3b. Gentle repulsion around Space planetoids so drifters curve cleanly around your workspace!
      for (const p of planetCenters) {
        if (!p) continue;
        const dxP = b.x - p.x;
        const dyP = b.y - p.y;
        const distP = Math.hypot(dxP, dyP);
        const safeR = Math.max(148, (p.orbitRx || 150) + 28);
        if (distP > 1 && distP < safeR) {
          const push = ((safeR - distP) / safeR) * 85;
          b.vx += (dxP / distP) * push * dt;
          b.vy += (dyP / distP) * push * dt;
        }
      }

      // 3c. Void corruption when passing near an active Void Eye or Spacetime Tear
      if (!b.corrupted && b.kind !== "comet") {
        for (const ev of events) {
          if (ev.phase !== "active" || (ev.kind !== "eye" && ev.kind !== "tear")) continue;
          const dEv = Math.hypot(b.x - (ev.curX ?? ev.x), b.y - (ev.curY ?? ev.y));
          if (dEv < 130) {
            b.corrupted = true;
            break;
          }
        }
      }

      // Soft speed cap & velocity damping (heavy, stately celestial drift)
      const maxSpd = b.kind === "comet" ? 210 : b.kind === "shard" ? 78 : 48;
      const spd = Math.hypot(b.vx, b.vy);
      if (spd > maxSpd) {
        b.vx = (b.vx / spd) * maxSpd;
        b.vy = (b.vy / spd) * maxSpd;
      }
      if (b.kind === "shard") {
        b.vx *= Math.pow(0.92, dt);
        b.vy *= Math.pow(0.92, dt);
      }

      // Record world-space dust trail for comets & fast spiraling bodies
      if (b.kind === "comet" || (distBh < 210 && spd > 38)) {
        const lastPt = b.trail[b.trail.length - 1];
        if (!lastPt || Math.hypot(b.x - lastPt.x, b.y - lastPt.y) >= (b.kind === "comet" ? 16 : 22)) {
          b.trail.push({ x: Math.round(b.x), y: Math.round(b.y) });
          const maxTrail = b.kind === "comet" ? 7 : 3;
          if (b.trail.length > maxTrail) b.trail.shift();
        }
      } else if (b.trail.length > 0) {
        b.trail.shift();
      }

      const nextX = b.x + b.vx * dt;
      const nextY = b.y + b.vy * dt;
      if (Math.hypot(nextX - b.x, nextY - b.y) >= 0.25) {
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

    // 3d. Real asteroid/derelict-to-body collisions -> shatter into flying ASCII shards!
    const shatteredIds = new Set();
    for (let i = 0; i < bodies.length; i++) {
      const a = bodies[i];
      if (!a || a.kind === "shard" || a.kind === "comet" || shatteredIds.has(a.id)) continue;
      for (let j = i + 1; j < bodies.length; j++) {
        const b = bodies[j];
        if (!b || b.kind === "shard" || b.kind === "comet" || shatteredIds.has(b.id)) continue;
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        if (dist < (a.radius || 20) + (b.radius || 20) - 4) {
          shatteredIds.add(a.id);
          shatteredIds.add(b.id);
          const mx = (a.x + b.x) * 0.5;
          const my = (a.y + b.y) * 0.5;
          addScar("impact", mx, my, now, { durationMs: 950, variant: a.corrupted || b.corrupted ? 1 : 0 });
          spawnShardBurst(mx, my, 4, now, {
            corrupted: a.corrupted || b.corrupted,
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

    // Maintain at most 2 quiet persistent drifting bodies, replenishing slowly so consumption leaves space empty!
    const solidCount = bodies.filter((b) => b.kind === "asteroid" || b.kind === "derelict").length;
    if (solidCount < 2 && now >= nextDrifterAt) {
      spawnDrifter(now, { vpW, vpH, camX, camY, z, planetCenters });
      nextDrifterAt = now + randInt(18000, 32000);
      changed = true;
    }

    // Rare rogue slingshot comet curving through the Singularity's gravity well
    if (now >= nextCometAt) {
      if (!bodies.some((b) => b.kind === "comet")) {
        spawnRogueComet(now, { vpW, vpH, camX, camY, z });
        changed = true;
      }
      nextCometAt = now + randInt(58000, 102000);
    }

    // 4. Advance Abyssal Leviathan (rare stately 5-segment serpentine crossing)
    if (leviathan) {
      if (now >= leviathan.endsAt) {
        leviathan = null;
        changed = true;
      } else {
        const elapsedS = (now - leviathan.spawnedAt) / 1000;
        const headX = leviathan.startX + leviathan.dir * leviathan.speed * elapsedS;
        const headY = leviathan.baseY + Math.sin(headX * leviathan.freq + leviathan.phase0) * leviathan.amp;
        const segSpacing = 56;
        const nextSegs = [];
        for (let s = 0; s < 5; s++) {
          const sx = headX - leviathan.dir * s * segSpacing;
          const sy = leviathan.baseY + Math.sin(sx * leviathan.freq + leviathan.phase0) * leviathan.amp;
          nextSegs.push({ x: sx, y: sy });
        }
        leviathan.segments = nextSegs;
        changed = true;
      }
    } else if (now >= nextLeviathanAt) {
      spawnLeviathan(now, { vpW, vpH, camX, camY, z });
      nextLeviathanAt = now + randInt(95000, 155000);
      changed = true;
    }

    // 5. Prune finished scars / ripples
    for (let i = scars.length - 1; i >= 0; i--) {
      if (now >= scars[i].endsAt) {
        scars.splice(i, 1);
        changed = true;
      }
    }

    // 6. Advance existing anomalies, rift births, void scars & predatory Void Eye gaze!
    for (let i = events.length - 1; i >= 0; i--) {
      const ev = events[i];
      if (now >= ev.endsAt) {
        if (ev.kind === "tear" && !ev.scared) {
          addScar("rift-scar", ev.curX ?? ev.x, ev.curY ?? ev.y, now, { durationMs: 14000 });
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

      // Spacetime Tear births a corrupted drifting asteroid ONLY if space isn't already crowded
      if (ev.kind === "tear" && ev.phase === "active" && !ev.birthed && now >= (ev.birthAt || 0)) {
        ev.birthed = true;
        if (solidCount < 3) {
          spawnDrifter(now, { vpW, vpH, camX, camY, z, planetCenters }, {
            kind: "asteroid",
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
          p = ev.kind === "tear" || ev.kind === "eclipse" ? raw : easeInOut(raw);
        }
        const nx = ev.x + (ev.dx || 0) * p;
        const ny = ev.y + (ev.dy || 0) * p;
        if (Math.hypot(nx - (ev.curX ?? ev.x), ny - (ev.curY ?? ev.y)) >= 0.35) {
          ev.curX = nx;
          ev.curY = ny;
          changed = true;
        }
      }

      // Predatory Void Eye tracks nearest passing drifter, blocked Space, or user cursor with uneasy lag
      if (ev.kind === "eye" && ev.phase === "active" && !ev.scared) {
        const ex = ev.curX ?? ev.x;
        const ey = ev.curY ?? ev.y;
        let nearestBody = null;
        let nearestD = 290;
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
            ev.gazeReadyAt = now + randInt(460, 880);
          } else if (ev.gazeDir !== desired && now >= (ev.gazeReadyAt || 0)) {
            ev.gazeDir = desired;
            changed = true;
          }
        }
      }
    }

    // 7. Spawn restrained deep-space anomalies (strictly max 1 calm, generous silence between events)
    const majorActive = events.filter((e) => e.kind !== "starburst");
    const maxMajor = 1;
    if (now >= nextMajorAt) {
      if (majorActive.length < maxMajor && !leviathan) {
        const activeKinds = new Set(majorActive.map((e) => e.kind));
        const pool = [
          { value: "eye", weight: activeKinds.has("eye") ? 0 : lastMajorKind === "eye" ? 0.7 : 2.6 },
          { value: "tear", weight: activeKinds.has("tear") ? 0 : lastMajorKind === "tear" ? 0.8 : 2.2 },
          { value: "tendril", weight: activeKinds.has("tendril") ? 0 : lastMajorKind === "tendril" ? 0.7 : 1.5 },
          { value: "eclipse", weight: activeKinds.has("eclipse") ? 0 : lastMajorKind === "eclipse" ? 0.3 : 1.0 },
        ].filter((item) => item.weight > 0);

        if (pool.length > 0) {
          const chosen = pickWeighted(pool);
          lastMajorKind = chosen;
          spawnEvent(chosen, now, { vpW, vpH, camX, camY, z, planetCenters, hasBlocked });
          changed = true;
        }
      }
      nextMajorAt = now + randInt(hasBlocked ? 13000 : 22000, hasBlocked ? 22000 : 38000);
    }

    // 8. Rare dying star collapse
    const starActive = events.filter((e) => e.kind === "starburst");
    if (now >= nextStarAt) {
      if (starActive.length < 1) {
        spawnEvent("starburst", now, { vpW, vpH, camX, camY, z, planetCenters, hasBlocked });
        changed = true;
      }
      nextStarAt = now + randInt(hasBlocked ? 14000 : 20000, hasBlocked ? 24000 : 36000);
    }

    return changed;
  }

  function getState() {
    return {
      singularity: singularity ? { ...singularity } : null,
      bodies: bodies.map((b) => ({ ...b, trail: b.trail ? b.trail.slice() : [] })),
      leviathan: leviathan ? { ...leviathan, segments: leviathan.segments.slice() } : null,
      scars: scars.slice(),
      events: events.map((ev) => ({ ...ev })),
    };
  }

  return {
    tick,
    dismissEvent,
    shatterBody,
    interactSingularity,
    resonateLandmark,
    triggerDoneRipple,
    getState,
  };
}
