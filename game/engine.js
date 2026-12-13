// engine.js — pure fishing rules: species rolls, tension, shop, contracts.
// No DOM and no canvas, so a headless bot can play whole sessions in tests.

import { SPECIES, RARITIES, GEAR, CONTRACTS } from './species.js';

export function makeRng(seed) {
  let s = (seed >>> 0) || 123456789;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
export function lerp(a, b, t) { return a + (b - a) * t; }

// Weight of a species for a cast: sky and depth must match, lure rarity
// lifts the top end, a perfect cast distance favours heavier fish.
export function speciesWeight(sp, sky, depth, lureRarity) {
  if (sp.skies.length && !sp.skies.includes(sky)) return 0;
  const depthGap = Math.abs(sp.depth - depth);
  if (depthGap > 1) return 0;
  const base = [100, 42, 15, 4.5, 1.1][sp.rarity];
  const lureLift = 1 + lureRarity * sp.rarity * 0.55;
  const depthFit = depthGap === 0 ? 1 : 0.35;
  return base * lureLift * depthFit;
}

export function rollSpecies(rng, sky, depth, lureRarity) {
  let total = 0;
  const weights = SPECIES.map((sp) => {
    const w = speciesWeight(sp, sky, depth, lureRarity);
    total += w;
    return w;
  });
  let pick = rng() * total;
  for (let i = 0; i < SPECIES.length; i++) {
    pick -= weights[i];
    if (pick <= 0 && weights[i] > 0) return SPECIES[i];
  }
  return SPECIES[0];
}

export function rollWeight(rng, sp, castQuality) {
  const t = Math.pow(rng(), 1.6 - castQuality * 0.7);
  return +(lerp(sp.kg[0], sp.kg[1], t)).toFixed(1);
}

export function catchValue(sp, kg, combo, mode) {
  const sizeBonus = 1 + (kg - sp.kg[0]) / Math.max(0.1, sp.kg[1] - sp.kg[0]);
  let coins = Math.round(sp.coins * sizeBonus * (1 + Math.max(0, combo - 1) * 0.25));
  if (mode === 'blitz') coins *= 2;
  return coins;
}

// The reel fight. tension 0 slack .. 1 snapping; the safe zone is a band
// that drifts with the fish. Holding reels in and raises tension, letting
// go drops it. Progress only grows inside the band.
export function newFight(sp, gear, bossPhase) {
  const strength = 0.35 + sp.rarity * 0.16 + (bossPhase ? 0.35 + bossPhase * 0.12 : 0);
  return {
    tension: 0.42,
    progress: 0,
    zoneCenter: 0.5,
    zoneWidth: Math.max(0.1, gear.rod.zone - sp.rarity * 0.018 - (bossPhase ? 0.05 : 0)),
    strength,
    reelSpeed: gear.rod.reel,
    phase: bossPhase || 0,
    surge: 0,
    surgeTimer: 1.4,
    state: 'fighting',
  };
}

export function stepFight(f, holding, dt, rng) {
  if (f.state !== 'fighting') return f;
  f.surgeTimer -= dt;
  if (f.surgeTimer <= 0) {
    f.surge = rng() < 0.55 ? f.strength * (0.5 + rng() * 0.7) : -f.strength * 0.45;
    f.surgeTimer = 0.9 + rng() * 1.3;
  }
  f.surge *= Math.pow(0.25, dt);
  const reelPull = holding ? 0.62 * f.reelSpeed : -0.55;
  f.tension = clamp(f.tension + (reelPull + f.surge) * dt, 0, 1.05);
  f.zoneCenter = clamp(0.5 + Math.sin(performanceNow(f) * (0.7 + f.strength)) * 0.16, 0.22, 0.78);
  const inZone = Math.abs(f.tension - f.zoneCenter) <= f.zoneWidth / 2;
  if (inZone) f.progress += dt * 0.16 * f.reelSpeed * (holding ? 1.25 : 0.7);
  else if (f.tension < f.zoneCenter - f.zoneWidth / 2) f.progress -= dt * 0.05;
  f.progress = clamp(f.progress, -0.25, 1);
  if (f.tension >= 1) f.state = 'snapped';
  else if (f.progress <= -0.25) f.state = 'escaped';
  else if (f.progress >= 1) f.state = 'landed';
  f.clock = (f.clock || 0) + dt;
  return f;
}

function performanceNow(f) { return f.clock || 0; }

// A simple auto-angler used by tests and the attract demo: hold while the
// tension marker sits below the safe band, release above it.
export function botHolding(f) {
  return f.tension < f.zoneCenter + f.zoneWidth * 0.18;
}

export function gearOf(levels) {
  return {
    rod: GEAR.rod[levels.rod],
    lure: GEAR.lure[levels.lure],
    bait: GEAR.bait[levels.bait],
  };
}

export function buyGear(state, track) {
  const level = state.gear[track];
  const next = GEAR[track][level + 1];
  if (!next) return { ok: false, why: 'max level' };
  if (state.coins < next.cost) return { ok: false, why: 'not enough coins' };
  state.coins -= next.cost;
  state.gear[track] += 1;
  return { ok: true, bought: next.name, cost: next.cost };
}

export function newContracts(rng) {
  const pool = [...CONTRACTS];
  const picked = [];
  while (picked.length < 3 && pool.length) {
    picked.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
  }
  return picked.map((c) => ({ ...c, progress: 0, done: false, seen: [] }));
}

export function contractEvent(contracts, ev) {
  const finished = [];
  for (const c of contracts) {
    if (c.done) continue;
    if (c.kind === 'catch') c.progress += 1;
    else if (c.kind === 'rare' && ev.rarity >= 2) c.progress += 1;
    else if (c.kind === 'kg') c.progress = +(c.progress + ev.kg).toFixed(1);
    else if (c.kind === 'deep' && ev.depth === 2) c.progress += 1;
    else if (c.kind === 'combo') c.progress = Math.max(c.progress, ev.combo);
    else if (c.kind === 'skies') {
      if (!c.seen.includes(ev.sky)) c.seen.push(ev.sky);
      c.progress = c.seen.length;
    }
    if (c.progress >= c.need) { c.done = true; finished.push(c); }
  }
  return finished;
}

export function rarityOf(sp) { return RARITIES[sp.rarity]; }
