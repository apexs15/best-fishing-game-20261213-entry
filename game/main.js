// main.js — AURORA SKY ANGLER game loop: cast, bite, tension reel, boss,
// shop, journal, contracts and three modes over a sea of cloudwater.

import { SPECIES, SKIES, GEAR, MODES, RARITIES } from './species.js';
import {
  makeRng, clamp, lerp, rollSpecies, rollWeight, catchValue,
  newFight, stepFight, gearOf, buyGear, newContracts, contractEvent, rarityOf,
} from './engine.js';
import { W, H, SEA_Y, drawSky, drawSea, drawCloud, drawAirship, drawFish, drawCoin, panel, text, roundRect } from './art.js';
import { SkyAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
const rng = makeRng(SHOT ? 20261213 : (Date.now() % 2147483647));
const audio = new SkyAudio();

const SAVE_KEY = 'aurora-sky-angler-v1';
function loadSave() {
  if (SHOT) return null;
  try { return JSON.parse(localStorage.getItem(SAVE_KEY)); } catch { return null; }
}
const saved = loadSave();

const S = {
  screen: 'title', // title | play | shop | journal | help | results
  phase: 'aim', // aim | charge | cast | wait | bite | reel | caught | message
  mode: 'endless',
  sky: 1,
  time: 0,
  coins: saved?.coins ?? 140,
  gear: saved?.gear ?? { rod: 0, lure: 0, bait: 0 },
  journal: saved?.journal ?? {},
  best: saved?.best ?? { coins: 0, kg: 0, combo: 0 },
  catches: 0, combo: 0, bestCombo: 0, totalKg: 0, dayCoins: 0,
  timer: 0, paused: false, muted: false,
  aimX: 880, power: 0, powerDir: 1, castT: 0,
  lure: { x: 0, y: 0, depth: 1, tx: 0 },
  waitT: 0, biteT: 0, hook: null, fight: null, bossPhase: 0, bossMeter: 0,
  caughtCard: null, message: '', messageT: 0, hint: 0,
  contracts: newContracts(rng),
  log: [],
  shake: 0, lightning: 0, lightningT: 3, weatherT: 50,
  mouse: { x: 880, y: 300, down: false },
  buttons: [],
  results: null,
  rodTip: { x: 380, y: 110 },
};

const ambient = [];
function spawnAmbient() {
  ambient.length = 0;
  for (let i = 0; i < 11; i++) {
    const depth = i % 3;
    const sp = rollSpecies(rng, S.sky, depth, 1.2);
    ambient.push({
      sp, depth,
      x: 420 + rng() * 800,
      y: SEA_Y + 55 + depth * 108 + rng() * 46,
      dir: rng() < 0.5 ? -1 : 1,
      speed: 22 + rng() * 42,
      size: 0.55 + sp.rarity * 0.22 + rng() * 0.35,
      phase: rng() * 9,
    });
  }
}
spawnAmbient();

const particles = [];
function burst(x, y, n, colors, speed, life, grav) {
  for (let i = 0; i < n; i++) {
    const a = rng() * Math.PI * 2;
    const v = (0.3 + rng() * 0.7) * (speed || 190);
    particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 70,
      life: (life || 0.9) * (0.5 + rng() * 0.8), maxLife: life || 0.9,
      color: colors[i % colors.length], r: 2.5 + rng() * 4.5, grav: grav == null ? 340 : grav,
    });
  }
}
const floaters = [];
function floater(str, x, y, color, size) {
  floaters.push({ str, x, y, color: color || '#ffd94d', size: size || 30, life: 1.7 });
}

function save() {
  if (SHOT) return;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      coins: S.coins, gear: S.gear, journal: S.journal, best: S.best,
    }));
  } catch { /* private mode: play on without saving */ }
}

function say(msg, secs) { S.message = msg; S.messageT = secs || 2.6; }

function startMode(mode) {
  S.mode = mode;
  S.screen = 'play';
  S.phase = 'aim';
  S.catches = 0; S.combo = 0; S.bestCombo = 0; S.totalKg = 0; S.dayCoins = 0;
  S.timer = mode === 'blitz' ? 90 : 0;
  S.contracts = newContracts(rng);
  S.log = [];
  S.bossMeter = 0; S.bossPhase = 0; S.hint = 0;
  say(MODES.find((m) => m.id === mode).name + ' — hold to charge your cast!', 3.2);
  audio.ensure();
}

function endRun(won) {
  S.results = {
    won, mode: S.mode, catches: S.catches, coins: S.dayCoins,
    kg: +S.totalKg.toFixed(1), combo: S.bestCombo,
    contractsDone: S.contracts.filter((c) => c.done).length,
  };
  S.best.coins = Math.max(S.best.coins, S.dayCoins);
  S.best.kg = Math.max(S.best.kg, S.results.kg);
  S.best.combo = Math.max(S.best.combo, S.bestCombo);
  save();
  S.screen = 'results';
}

function beginCharge() {
  if (S.phase !== 'aim') return;
  S.phase = 'charge';
  S.power = 0;
  S.powerDir = 1;
}

function releaseCast() {
  if (S.phase !== 'charge') return;
  const quality = 1 - Math.abs(S.power - 0.82) / 0.82; // sweet spot near full
  S.castQuality = clamp(quality, 0, 1);
  S.lure.tx = clamp(430 + S.power * 760 + (S.aimX - 880) * 0.18, 440, 1210);
  S.lure.x = S.rodTip.x;
  S.lure.y = S.rodTip.y;
  S.castT = 0;
  S.phase = 'cast';
  audio.cast();
}

function lureLands() {
  const gear = gearOf(S.gear);
  S.phase = 'wait';
  S.lure.y = SEA_Y + 55 + S.lure.depth * 108;
  S.waitT = (2.6 + rng() * 3.4) * gear.bait.wait;
  burst(S.lure.x, SEA_Y + 6, 26, ['#ffffff', '#bfefff', '#ffd9ec'], 210, 0.8);
  audio.splash();
  if (S.hint < 2) say('Lure down! W/S or 1-3 picks depth — watch for the bite!', 2.8);
}

function startBite() {
  const gear = gearOf(S.gear);
  const boss = S.bossMeter >= 6;
  if (boss) {
    S.hook = { sp: SPECIES.find((s) => s.id === 'leviathanyoung'), kg: 88.5, boss: true };
    S.bossPhase = 1;
    audio.bossRoar();
    S.shake = 14;
    say('THE SKY LEVIATHAN TAKES THE LURE!', 3);
  } else {
    const sp = rollSpecies(rng, S.sky, S.lure.depth, gear.lure.rarity);
    S.hook = { sp, kg: rollWeight(rng, sp, S.castQuality || 0.5), boss: false };
  }
  S.phase = 'bite';
  S.biteT = 0.95 * gear.bait.bite;
  burst(S.lure.x, SEA_Y + 4, 30, ['#ffffff', '#ffe14d'], 260, 0.7);
  audio.bite();
}

function hookFish() {
  if (S.phase !== 'bite') return;
  const gear = gearOf(S.gear);
  S.fight = newFight(S.hook.sp, gear, S.hook.boss ? S.bossPhase : 0);
  S.phase = 'reel';
  say(S.hook.boss ? `Leviathan phase ${S.bossPhase}/3 — hold to reel, stay in the green!`
    : 'Hooked! Hold to reel — keep the marker in the green zone!', 2.6);
}

function missBite() {
  S.combo = 0;
  S.phase = 'aim';
  S.hook = null;
  say('Too slow — it slipped the lure. Combo lost.', 2.2);
  audio.escape();
}

function landCatch() {
  const { sp, kg, boss } = S.hook;
  S.combo += 1;
  S.bestCombo = Math.max(S.bestCombo, S.combo);
  S.catches += 1;
  S.totalKg += kg;
  let coins = catchValue(sp, kg, S.combo, S.mode);
  if (boss) coins += 900;
  S.coins += coins;
  S.dayCoins += coins;
  const prev = S.journal[sp.id];
  const isNew = !prev;
  S.journal[sp.id] = {
    count: (prev?.count || 0) + 1,
    bestKg: Math.max(prev?.bestKg || 0, kg),
  };
  S.log.unshift({ name: sp.name, kg, coins, rarity: sp.rarity });
  S.log = S.log.slice(0, 6);
  const finished = contractEvent(S.contracts, {
    rarity: sp.rarity, kg, depth: sp.depth, combo: S.combo, sky: S.sky,
  });
  let contractCoins = 0;
  for (const c of finished) { contractCoins += c.reward; S.coins += c.reward; S.dayCoins += c.reward; }
  S.caughtCard = { sp, kg, coins, isNew, boss, contractCoins, combo: S.combo };
  S.phase = 'caught';
  S.bossMeter = boss ? 0 : S.bossMeter + 1;
  S.bossPhase = 0;
  burst(760, 300, 70, ['#ffd94d', sp.glow, '#ffffff', rarityOf(sp).color], 330, 1.3);
  floater('+' + coins + ' coins', 760, 190, '#ffd94d', 38);
  audio.catchFanfare(sp.rarity);
  audio.coin();
  save();
  if (S.mode === 'contract' && S.contracts.every((c) => c.done)) {
    setTimeout(() => { if (S.screen === 'play') endRun(true); }, 2600);
  }
}

function loseFish(kind) {
  S.combo = 0;
  S.phase = 'aim';
  if (S.hook?.boss) { S.bossMeter = 3; S.bossPhase = 0; }
  S.hook = null;
  S.fight = null;
  say(kind === 'snapped'
    ? 'SNAP! Over-tension broke the line. Release before the red!'
    : 'Slack line — the fish shook free. Keep reeling in the green!', 2.8);
  if (kind === 'snapped') audio.snap(); else audio.escape();
}

function switchSky(delta) {
  S.sky = (S.sky + delta + SKIES.length) % SKIES.length;
  spawnAmbient();
  say(SKIES[S.sky].name + ' — ' + SKIES[S.sky].tag, 2.6);
}

function update(dt) {
  S.time += dt;
  if (S.messageT > 0) S.messageT -= dt;
  S.shake = Math.max(0, S.shake - dt * 26);
  const sky = SKIES[S.sky];
  if (sky.storm) {
    S.lightningT -= dt;
    if (S.lightningT <= 0) { S.lightning = 1; S.lightningT = 2.5 + rng() * 5; audio.thunder(); }
  }
  S.lightning = Math.max(0, S.lightning - dt * 5);
  for (const f of ambient) {
    f.x += f.dir * f.speed * dt;
    if (f.x > 1330) { f.x = 1330; f.dir = -1; }
    if (f.x < 360) { f.x = 360; f.dir = 1; }
  }
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.grav * dt;
    if (p.life <= 0) particles.splice(i, 1);
  }
  for (let i = floaters.length - 1; i >= 0; i--) {
    floaters[i].life -= dt;
    floaters[i].y -= dt * 44;
    if (floaters[i].life <= 0) floaters.splice(i, 1);
  }
  if (S.screen !== 'play' || S.paused) return;
  if (SHOT) return; // showcase states hold still for the camera

  if (S.mode === 'blitz') {
    S.timer -= dt;
    if (S.timer <= 0) { S.timer = 0; endRun(S.dayCoins > 0); return; }
  }
  if (S.mode === 'endless') {
    S.weatherT -= dt;
    if (S.weatherT <= 0) { S.weatherT = 55; switchSky(1); }
  }

  if (S.phase === 'charge') {
    S.power += S.powerDir * dt * 1.15;
    if (S.power >= 1) { S.power = 1; S.powerDir = -1; }
    if (S.power <= 0) { S.power = 0; S.powerDir = 1; }
  } else if (S.phase === 'cast') {
    S.castT += dt * 1.7;
    const t = Math.min(1, S.castT);
    S.lure.x = lerp(S.rodTip.x, S.lure.tx, t);
    S.lure.y = lerp(S.rodTip.y, SEA_Y + 4, t) - Math.sin(t * Math.PI) * 150;
    if (t >= 1) lureLands();
  } else if (S.phase === 'wait') {
    const targetY = SEA_Y + 55 + S.lure.depth * 108;
    S.lure.y = lerp(S.lure.y, targetY, Math.min(1, dt * 3));
    S.waitT -= dt;
    if (rng() < dt * 2.2) burst(S.lure.x, SEA_Y + 8, 3, ['#ffffff'], 60, 0.5, 120);
    if (S.waitT <= 0) startBite();
  } else if (S.phase === 'bite') {
    S.biteT -= dt;
    if (S.biteT <= 0) missBite();
  } else if (S.phase === 'reel' && S.fight) {
    const holding = S.mouse.down || keys.has(' ');
    stepFight(S.fight, holding, dt, rng);
    if (holding && rng() < dt * 14) audio.reelTick();
    const f = S.fight;
    if (f.state === 'landed') {
      if (S.hook.boss && S.bossPhase < 3) {
        S.bossPhase += 1;
        S.fight = newFight(S.hook.sp, gearOf(S.gear), S.bossPhase);
        S.shake = 10;
        audio.bossRoar();
        say(`Phase ${S.bossPhase}/3 — it dives deeper! Zone narrows!`, 2.4);
        burst(S.lure.x, SEA_Y, 44, ['#ffffff', '#ff8a5a'], 300, 1);
      } else {
        landCatch();
      }
    } else if (f.state === 'snapped' || f.state === 'escaped') {
      loseFish(f.state);
    }
  }
}

// ---- input ---------------------------------------------------------------
const keys = new Set();
function canvasPos(ev) {
  const r = canvas.getBoundingClientRect();
  const cx = ev.touches ? ev.touches[0].clientX : ev.clientX;
  const cy = ev.touches ? ev.touches[0].clientY : ev.clientY;
  return { x: (cx - r.left) / r.width * W, y: (cy - r.top) / r.height * H };
}

function press(x, y) {
  audio.ensure();
  for (const b of S.buttons) {
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) { b.action(); return true; }
  }
  if (S.screen !== 'play' || S.paused) return false;
  if (S.phase === 'aim') beginCharge();
  else if (S.phase === 'bite') hookFish();
  else if (S.phase === 'caught') { S.phase = 'aim'; S.caughtCard = null; S.hint += 1; }
  return false;
}

function release() {
  if (S.screen === 'play' && !S.paused && S.phase === 'charge') releaseCast();
}

canvas.addEventListener('mousemove', (ev) => {
  const p = canvasPos(ev);
  S.mouse.x = p.x; S.mouse.y = p.y;
  if (S.phase === 'aim') S.aimX = clamp(p.x, 440, 1210);
});
canvas.addEventListener('mousedown', (ev) => {
  const p = canvasPos(ev);
  S.mouse.down = true;
  press(p.x, p.y);
});
window.addEventListener('mouseup', () => { S.mouse.down = false; release(); });
canvas.addEventListener('touchstart', (ev) => {
  ev.preventDefault();
  const p = canvasPos(ev);
  S.mouse.down = true; S.mouse.x = p.x; S.mouse.y = p.y;
  if (S.phase === 'aim') S.aimX = clamp(p.x, 440, 1210);
  press(p.x, p.y);
}, { passive: false });
canvas.addEventListener('touchmove', (ev) => {
  ev.preventDefault();
  const p = canvasPos(ev);
  S.mouse.x = p.x; S.mouse.y = p.y;
}, { passive: false });
canvas.addEventListener('touchend', (ev) => {
  ev.preventDefault();
  S.mouse.down = false;
  release();
}, { passive: false });

window.addEventListener('keydown', (ev) => {
  const k = ev.key.toLowerCase();
  if (ev.repeat) return;
  keys.add(k);
  audio.ensure();
  if (k === 'm') { S.muted = audio.toggleMute(); return; }
  if (k === 'p' || k === 'escape') {
    if (S.screen === 'play') S.paused = !S.paused;
    else if (['shop', 'journal', 'help'].includes(S.screen)) S.screen = S.returnTo || 'title';
    return;
  }
  if (k === 'h') { S.returnTo = S.screen === 'help' ? S.returnTo : S.screen; S.screen = S.screen === 'help' ? (S.returnTo || 'title') : 'help'; return; }
  if (k === 'b') { S.returnTo = S.screen === 'shop' ? S.returnTo : S.screen; S.screen = S.screen === 'shop' ? (S.returnTo || 'title') : 'shop'; return; }
  if (k === 'j') { S.returnTo = S.screen === 'journal' ? S.returnTo : S.screen; S.screen = S.screen === 'journal' ? (S.returnTo || 'title') : 'journal'; return; }
  if (S.screen === 'title') {
    if (k === '1') startMode('endless');
    if (k === '2') startMode('blitz');
    if (k === '3') startMode('contract');
    if (k === 'q') switchSky(-1);
    if (k === 'e') switchSky(1);
    return;
  }
  if (S.screen !== 'play' || S.paused) return;
  if (k === 'q') switchSky(-1);
  if (k === 'e') switchSky(1);
  if (k === 'w' || k === 'arrowup') S.lure.depth = Math.max(0, S.lure.depth - 1);
  if (k === 's' || k === 'arrowdown') S.lure.depth = Math.min(2, S.lure.depth + 1);
  if (k === '1') S.lure.depth = 0;
  if (k === '2') S.lure.depth = 1;
  if (k === '3') S.lure.depth = 2;
  if (k === ' ') {
    ev.preventDefault();
    if (S.phase === 'aim') beginCharge();
    else if (S.phase === 'bite') hookFish();
    else if (S.phase === 'caught') { S.phase = 'aim'; S.caughtCard = null; S.hint += 1; }
  }
});
window.addEventListener('keyup', (ev) => {
  const k = ev.key.toLowerCase();
  keys.delete(k);
  if (k === ' ') release();
});

// ---- actions handed to the render module ---------------------------------
import { render } from './render.js';

S.ambientFish = ambient;
S.splashAt = (x, y) => burst(x, y, 16, ['#ffffff', '#bfefff'], 170, 0.7);

const actions = {
  startMode,
  switchSky,
  open(name) { S.returnTo = S.screen; S.screen = name; },
  back() { S.screen = S.returnTo || 'title'; },
  toTitle() { S.screen = 'title'; S.phase = 'aim'; },
  mute() { audio.ensure(); S.muted = audio.toggleMute(); },
  buy(track) {
    const result = buyGear(S, track);
    if (result.ok) { audio.buy(); say(`Bought ${result.bought}!`, 2.2); save(); }
    else say(result.why === 'max level' ? 'Already top tier!' : 'Not enough coins yet — catch more fish!', 2.2);
  },
};

// ---- deterministic showcase states for screenshots (?shot=...) -----------
// Real game states reached through the same code paths a player uses,
// pre-populated so a still frame shows the game mid-action.
function preset(name) {
  // startMode first (it resets the day), then dress the state for the camera
  if (name === 'shop') startMode('contract');
  else if (name !== 'title') startMode('endless');
  S.coins = 1280;
  S.catches = 14;
  S.combo = 4;
  S.bestCombo = 6;
  S.totalKg = 63.4;
  S.dayCoins = 940;
  S.gear = { rod: 2, lure: 2, bait: 1 };
  S.best = { coins: 940, kg: 63.4, combo: 6 };
  const known = ['puffminnow', 'cloudguppy', 'mistperch', 'skykoi', 'violettetra',
    'brassbream', 'auroratetra', 'sunfin', 'moonmanta', 'crystalpike', 'thunderkoi',
    'cloudwhale', 'dawnskimmer', 'pebblecarp', 'frostling', 'rosalind'];
  for (const id of known) {
    const sp = SPECIES.find((s) => s.id === id);
    S.journal[id] = { count: 1 + Math.floor(rng() * 5), bestKg: +(sp.kg[0] + rng() * (sp.kg[1] - sp.kg[0])).toFixed(1) };
  }
  S.log = [
    { name: 'Aurora Tetra', kg: 2.1, coins: 118, rarity: 2 },
    { name: 'Sky Koi', kg: 3.4, coins: 74, rarity: 1 },
    { name: 'Moon Manta', kg: 12.8, coins: 162, rarity: 2 },
    { name: 'Cloud Whale Calf', kg: 84.0, coins: 412, rarity: 3 },
    { name: 'Mist Perch', kg: 1.9, coins: 18, rarity: 0 },
  ];
  S.contracts[0].progress = Math.min(4, S.contracts[0].need - 1);
  S.contracts[1].progress = Math.min(1, S.contracts[1].need - 1);
  if (name === 'title') {
    S.sky = 0;
    S.screen = 'title';
    spawnAmbient();
  } else if (name === 'reel') {
    S.sky = 1;
    spawnAmbient();
    S.lure = { x: 900, y: SEA_Y + 160, depth: 1, tx: 900 };
    S.hook = { sp: SPECIES.find((s) => s.id === 'auroradragon'), kg: 24.6, boss: false };
    S.fight = newFight(S.hook.sp, gearOf(S.gear), 0);
    S.fight.tension = 0.52;
    S.fight.progress = 0.46;
    S.fight.clock = 3.2;
    S.phase = 'reel';
    S.message = 'Legendary on the line — keep the marker in the green!';
    S.messageT = 99;
  } else if (name === 'shop') {
    S.sky = 3;
    spawnAmbient();
    S.screen = 'shop';
    S.returnTo = 'play';
  } else if (name === 'boss') {
    S.sky = 2;
    spawnAmbient();
    S.lure = { x: 920, y: SEA_Y + 215, depth: 2, tx: 920 };
    S.hook = { sp: SPECIES.find((s) => s.id === 'leviathanyoung'), kg: 88.5, boss: true };
    S.bossPhase = 2;
    S.fight = newFight(S.hook.sp, gearOf(S.gear), 2);
    S.fight.tension = 0.55;
    S.fight.progress = 0.38;
    S.fight.clock = 5.1;
    S.phase = 'reel';
    S.message = 'Phase 2/3 — it dives deeper! Zone narrows!';
    S.messageT = 99;
  } else if (name === 'caught') {
    S.sky = 3;
    spawnAmbient();
    const sp = SPECIES.find((s) => s.id === 'cloudwhale');
    S.caughtCard = { sp, kg: 84.0, coins: 412, isNew: true, boss: false, contractCoins: 90, combo: 4 };
    S.phase = 'caught';
  }
  S.time = 7.3;
}
if (SHOT) preset(SHOT);

// ---- main loop -------------------------------------------------------------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  render(ctx, S, particles, floaters, actions);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Exposed for headless bot tests; harmless in the browser.
window.__skyAngler = { S, startMode, beginCharge, releaseCast, hookFish, SPECIES, SKIES };
