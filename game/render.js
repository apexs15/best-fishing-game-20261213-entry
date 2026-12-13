// render.js — screens and HUD painting for AURORA SKY ANGLER.
// Split from main.js so the loop/input file and the painting file each
// keep one job; main.js hands this module a view of the state each frame.

import { SPECIES, SKIES, GEAR, MODES, RARITIES } from './species.js';
import { clamp, lerp, gearOf, rarityOf } from './engine.js';
import { W, H, SEA_Y, drawSky, drawSea, drawCloud, drawAirship, drawFish, drawCoin, panel, text, roundRect } from './art.js';

export function button(ctx, S, x, y, w, h, label, action, fill, size) {
  const hover = S.mouse.x >= x && S.mouse.x <= x + w && S.mouse.y >= y && S.mouse.y <= y + h;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,25,0.5)';
  ctx.shadowBlur = hover ? 16 : 8;
  ctx.shadowOffsetY = 4;
  roundRect(ctx, x, y, w, h, 13);
  ctx.fillStyle = fill || (hover ? '#ff8a3c' : '#e85a6e');
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = hover ? '#ffffff' : 'rgba(255,255,255,0.65)';
  ctx.stroke();
  ctx.restore();
  text(ctx, label, x + w / 2, y + h / 2 + 1, size || 21, '#ffffff', 'center', 900);
  S.buttons.push({ x, y, w, h, action });
}

function drawScene(ctx, S, particles, floaters) {
  const sky = SKIES[S.sky];
  const t = S.time;
  ctx.save();
  if (S.shake > 0) {
    ctx.translate((Math.random() - 0.5) * S.shake, (Math.random() - 0.5) * S.shake);
  }
  drawSky(ctx, sky, t, S.lightning);
  // drifting clouds behind and in front of the sea line
  for (let i = 0; i < 7; i++) {
    const cx = ((i * 263 + t * (9 + i * 3)) % (W + 320)) - 160;
    drawCloud(ctx, cx, 52 + (i * 47) % 210, 0.8 + (i % 3) * 0.35, sky.cloud, 0.5);
  }
  drawSea(ctx, sky, t);
  // ambient fish: silhouettes deep, full colour near the surface
  for (const f of S.ambientFish) {
    const bobY = f.y + Math.sin(t * 1.6 + f.phase) * 7;
    if (f.depth === 2) drawFish(ctx, f.sp, f.x, bobY, f.size, t + f.phase, f.dir < 0, 0.85, true);
    else drawFish(ctx, f.sp, f.x, bobY, f.size, t + f.phase, f.dir < 0, f.depth === 1 ? 0.8 : 0.95, false);
  }
  // hero jumper on the title / attract scene
  if (S.screen === 'title') {
    const jump = Math.abs(Math.sin(t * 0.85));
    const hero = SPECIES.find((s) => s.id === 'auroradragon');
    const hx = 985 + Math.sin(t * 0.85) * 70;
    const hy = SEA_Y - 62 - jump * 48;
    drawFish(ctx, hero, hx, hy, 2.15, t, Math.cos(t * 0.85) < 0, 1, false);
    const koi = SPECIES.find((s) => s.id === 'skykoi');
    drawFish(ctx, koi, 545, SEA_Y - 30 - Math.abs(Math.sin(t * 1.15 + 2)) * 64, 1.7, t + 3, false, 1, false);
    if (jump < 0.06 && Math.random() < 0.5) S.splashAt(hx, SEA_Y + 6);
  }
  // boss body looming in the deep during the fight
  if (S.phase === 'reel' && S.hook?.boss) {
    const bx = lerp(980, 560, S.fight.progress);
    drawFish(ctx, S.hook.sp, bx, SEA_Y + 190 + Math.sin(t * 2.2) * 16, 3.4, t, true, 0.96, false);
  }
  const bend = S.phase === 'reel' && S.fight ? S.fight.tension : S.phase === 'charge' ? S.power * 0.5 : 0.12;
  const swing = S.phase === 'cast' ? Math.sin(Math.min(1, S.castT) * Math.PI) : 0;
  S.rodTip = drawAirship(ctx, t, bend, swing);
  drawLineAndLure(ctx, S, t);
  // foreground cloud wisps at the deck level
  drawCloud(ctx, 240 + Math.sin(t * 0.4) * 18, SEA_Y + 26, 1.15, sky.cloud, 0.75);
  drawCloud(ctx, 1150, SEA_Y + 44, 0.95, sky.cloud, 0.6);
  for (const p of particles) {
    ctx.save();
    ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  for (const f of floaters) {
    ctx.save();
    ctx.globalAlpha = clamp(f.life, 0, 1);
    text(ctx, f.str, f.x, f.y, f.size, f.color, 'center', 900);
    ctx.restore();
  }
  ctx.restore();
}

function drawLineAndLure(ctx, S, t) {
  const tip = S.rodTip;
  ctx.save();
  ctx.lineWidth = 2.6;
  if ((S.phase === 'aim' || S.phase === 'charge') && S.screen === 'play') {
    // aim marker + dotted arc preview
    const tx = S.phase === 'charge' ? clamp(430 + S.power * 760 + (S.aimX - 880) * 0.18, 440, 1210) : S.aimX;
    ctx.setLineDash([7, 9]);
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) {
      const u = i / 24;
      const x = lerp(tip.x, tx, u);
      const y = lerp(tip.y, SEA_Y + 4, u) - Math.sin(u * Math.PI) * 150;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = '#ffd94d';
    ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.ellipse(tx, SEA_Y + 8, 34 + Math.sin(t * 5) * 5, 10, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(tx, SEA_Y + 8, 15, 5, 0, 0, Math.PI * 2); ctx.stroke();
    // lure dangling from the tip
    const lx = tip.x + 4, ly = tip.y + 42 + Math.sin(t * 2.4) * 5;
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y); ctx.lineTo(lx, ly); ctx.stroke();
    drawLure(ctx, lx, ly, t);
  } else if (['cast', 'wait', 'bite', 'reel'].includes(S.phase) && S.screen === 'play') {
    let fx = S.lure.x, fy = S.lure.y;
    if (S.phase === 'reel' && S.hook) {
      fx = lerp(S.lure.x, 470, S.fight.progress * 0.82);
      fy = lerp(S.lure.y, SEA_Y + 30, S.fight.progress * 0.75) + Math.sin(t * 9) * 8;
      if (!S.hook.boss) {
        drawFish(ctx, S.hook.sp, fx, fy, 0.9 + S.hook.sp.rarity * 0.34, t, true, 1, false);
      }
    }
    const sag = S.phase === 'reel' ? (1 - S.fight.tension) * 90 : 46;
    ctx.strokeStyle = S.phase === 'reel' && S.fight.tension > 0.86 ? '#ff5a3c' : 'rgba(255,255,255,0.92)';
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + fx) / 2, Math.max(tip.y, fy) + sag, fx, fy);
    ctx.stroke();
    if (S.phase !== 'reel') drawLure(ctx, fx, fy, t);
    if (S.phase === 'wait') {
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(fx, SEA_Y + 8, 26 + Math.sin(t * 3.4) * 7, 8, 0, 0, Math.PI * 2);
      ctx.stroke();
      // depth selector ticks beside the lure
      for (let d = 0; d < 3; d++) {
        const y = SEA_Y + 55 + d * 108;
        ctx.beginPath(); ctx.arc(fx + 44, y, d === S.lure.depth ? 9 : 5, 0, Math.PI * 2);
        ctx.fillStyle = d === S.lure.depth ? '#ffd94d' : 'rgba(255,255,255,0.45)';
        ctx.fill();
      }
    }
    if (S.phase === 'bite') {
      const pulse = 1 + Math.sin(t * 18) * 0.14;
      ctx.save();
      ctx.translate(fx, SEA_Y - 66);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = '#ffd94d';
      ctx.beginPath(); ctx.arc(0, 0, 34, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = 4; ctx.strokeStyle = '#b8860b'; ctx.stroke();
      text(ctx, '!', 0, 3, 52, '#7a3c00', 'center', 900);
      ctx.restore();
      text(ctx, 'CLICK / SPACE — HOOK IT!', fx, SEA_Y - 122, 27, '#ffd94d', 'center', 900);
    }
  }
  ctx.restore();
}

function drawLure(ctx, x, y, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(t * 3) * 0.3);
  ctx.shadowColor = '#ffe14d';
  ctx.shadowBlur = 16;
  ctx.beginPath(); ctx.ellipse(0, 0, 13, 8, 0.5, 0, Math.PI * 2);
  ctx.fillStyle = '#ff5a3c'; ctx.fill();
  ctx.shadowBlur = 0;
  ctx.beginPath(); ctx.ellipse(-3, -3, 7, 4, 0.5, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff'; ctx.fill();
  ctx.strokeStyle = '#d9e6f2'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(4, 10, 7, 0.2, 2.6); ctx.stroke();
  ctx.restore();
}

function drawHud(ctx, S, actions) {
  const sky = SKIES[S.sky];
  // top-left: coins + catch count + combo
  panel(ctx, 16, 14, 332, 64);
  drawCoin(ctx, 48, 46, 17, S.time);
  text(ctx, String(S.coins), 76, 47, 30, '#ffd94d', 'left', 900);
  text(ctx, `CAUGHT ${S.catches}`, 176, 36, 19, '#ffffff', 'left', 900);
  text(ctx, S.combo > 1 ? `COMBO x${S.combo}` : `${S.totalKg.toFixed(1)} kg today`, 176, 61, 17,
    S.combo > 1 ? '#7dffb0' : '#bfe8ff', 'left', 800);
  // top-center: mode + timer / contracts
  panel(ctx, 462, 14, 356, 64);
  const modeName = MODES.find((m) => m.id === S.mode).name.toUpperCase();
  if (S.mode === 'blitz') {
    text(ctx, `${Math.ceil(S.timer)}s`, 640, 40, 34, S.timer < 15 ? '#ff7a5a' : '#ffffff', 'center', 900);
    text(ctx, `${modeName} · ${S.dayCoins} coins`, 640, 66, 16, '#bfe8ff', 'center', 800);
  } else if (S.mode === 'contract') {
    const done = S.contracts.filter((c) => c.done).length;
    text(ctx, `CONTRACTS ${done}/3`, 640, 40, 28, '#ffffff', 'center', 900);
    text(ctx, S.contracts.map((c) => `${c.done ? '✓' : '○'} ${c.name}`).join('   '), 640, 66, 15, '#bfe8ff', 'center', 700);
  } else {
    text(ctx, modeName, 640, 40, 27, '#ffffff', 'center', 900);
    const left = Math.max(0, 6 - S.bossMeter);
    text(ctx, S.bossMeter >= 6 ? 'LEVIATHAN IS CIRCLING…' : `Leviathan in ${left} catches`, 640, 66, 16, '#ffb8d9', 'center', 800);
  }
  // top-right: sky switcher + buttons
  panel(ctx, 896, 14, 368, 64);
  text(ctx, sky.name, 1080, 36, 21, '#ffffff', 'center', 900);
  text(ctx, 'Q / E switch sky', 1080, 61, 15, '#bfe8ff', 'center', 700);
  button(ctx, S, 906, 24, 44, 44, '◀', () => actions.switchSky(-1), '#2a4a8a', 20);
  button(ctx, S, 1210, 24, 44, 44, '▶', () => actions.switchSky(1), '#2a4a8a', 20);
  // bottom bar: gear + shop/journal/help/mute
  panel(ctx, 16, H - 66, 700, 52);
  const gear = gearOf(S.gear);
  text(ctx, `ROD ${gear.rod.name}`, 34, H - 40, 17, '#ffffff', 'left', 800);
  text(ctx, `LURE ${gear.lure.name}`, 300, H - 40, 17, '#bfe8ff', 'left', 800);
  text(ctx, `BAIT ${gear.bait.name}`, 540, H - 40, 17, '#ffd9ec', 'left', 800);
  button(ctx, S, 736, H - 66, 128, 52, 'SHOP [B]', () => actions.open('shop'), '#1fa88a', 19);
  button(ctx, S, 876, H - 66, 150, 52, 'JOURNAL [J]', () => actions.open('journal'), '#6a3df0', 19);
  button(ctx, S, 1038, H - 66, 104, 52, 'HELP [H]', () => actions.open('help'), '#2a4a8a', 19);
  button(ctx, S, 1154, H - 66, 110, 52, S.muted ? 'SOUND OFF' : 'SOUND ON', () => actions.mute(), '#44579e', 17);
  // message banner
  if (S.messageT > 0 && S.message && S.phase !== 'reel') {
    ctx.save();
    ctx.globalAlpha = clamp(S.messageT, 0, 1);
    panel(ctx, 290, 92, 700, 46, 'rgba(40,16,70,0.85)');
    text(ctx, S.message, 640, 116, 21, '#ffe9a8', 'center', 900);
    ctx.restore();
  }
  if (S.phase === 'charge') drawPowerMeter(ctx, S);
  if (S.phase === 'reel' && S.fight) drawTensionBar(ctx, S);
  if (S.phase === 'aim' && S.hint < 3) {
    text(ctx, 'Aim with mouse · HOLD click/Space to charge · release in the gold to cast far',
      640, H - 92, 20, '#ffffff', 'center', 900);
  }
  if (S.paused) {
    ctx.fillStyle = 'rgba(4,8,30,0.62)';
    ctx.fillRect(0, 0, W, H);
    text(ctx, 'PAUSED', 640, 320, 64, '#ffffff', 'center', 900);
    text(ctx, 'P to resume · B shop · J journal · H help', 640, 378, 22, '#bfe8ff', 'center', 800);
  }
}

function drawPowerMeter(ctx, S) {
  const x = 440, y = 150, w = 400, h = 34;
  panel(ctx, x - 16, y - 44, w + 32, 96);
  text(ctx, 'CAST POWER — release in the GOLD!', 640, y - 20, 20, '#ffe9a8', 'center', 900);
  roundRect(ctx, x, y, w, h, 10);
  ctx.fillStyle = '#12204a'; ctx.fill();
  const gold = ctx.createLinearGradient(x, 0, x + w, 0);
  gold.addColorStop(0, '#2a9df4'); gold.addColorStop(0.62, '#37d67a');
  gold.addColorStop(0.82, '#ffd94d'); gold.addColorStop(1, '#ff5a3c');
  roundRect(ctx, x, y, w * S.power, h, 10);
  ctx.fillStyle = gold; ctx.fill();
  ctx.fillStyle = 'rgba(255,217,77,0.35)';
  ctx.fillRect(x + w * 0.74, y, w * 0.16, h);
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5;
  roundRect(ctx, x, y, w, h, 10); ctx.stroke();
}

function drawTensionBar(ctx, S) {
  const f = S.fight;
  const x = 390, y = 148, w = 500, h = 36;
  panel(ctx, x - 18, y - 50, w + 36, 122);
  const label = S.hook.boss
    ? `SKY LEVIATHAN — PHASE ${S.bossPhase}/3`
    : `${S.hook.sp.name.toUpperCase()} · ${S.hook.kg} kg · ${rarityOf(S.hook.sp).label}`;
  text(ctx, label, 640, y - 26, 21, S.hook.boss ? '#ff9e7a' : '#ffffff', 'center', 900);
  roundRect(ctx, x, y, w, h, 10);
  ctx.fillStyle = '#12204a'; ctx.fill();
  // slack red | safe green | snap red
  const zoneL = x + w * (f.zoneCenter - f.zoneWidth / 2);
  const zoneW = w * f.zoneWidth;
  ctx.fillStyle = 'rgba(255,90,60,0.55)';
  ctx.fillRect(x, y, zoneL - x, h);
  ctx.fillRect(zoneL + zoneW, y, x + w - zoneL - zoneW, h);
  ctx.fillStyle = '#37d67a';
  ctx.fillRect(zoneL, y, zoneW, h);
  text(ctx, 'SLACK', x + 42, y + h / 2, 15, '#ffffff', 'center', 900);
  text(ctx, 'SAFE', zoneL + zoneW / 2, y + h / 2, 15, '#06351c', 'center', 900);
  text(ctx, 'SNAP!', x + w - 42, y + h / 2, 15, '#ffffff', 'center', 900);
  const mx = x + w * clamp(f.tension, 0, 1);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(mx, y - 10); ctx.lineTo(mx - 11, y - 26); ctx.lineTo(mx + 11, y - 26);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(mx - 3, y - 4, 6, h + 8);
  // landing progress
  const py = y + h + 12;
  roundRect(ctx, x, py, w, 18, 8);
  ctx.fillStyle = '#12204a'; ctx.fill();
  roundRect(ctx, x, py, w * clamp(f.progress, 0, 1), 18, 8);
  ctx.fillStyle = '#ffd94d'; ctx.fill();
  text(ctx, 'LANDING', x + w - 52, py + 10, 13, '#bfe8ff', 'center', 900);
}

function drawTitle(ctx, S, actions) {
  // banner
  panel(ctx, 330, 88, 620, 118, 'rgba(16,10,54,0.78)');
  text(ctx, 'AURORA SKY ANGLER', 640, 132, 52, '#ffd94d', 'center', 900);
  text(ctx, '24 sky species · 4 skies · 3 modes · 1 leviathan', 640, 176, 22, '#bfe8ff', 'center', 800);
  // mode cards
  MODES.forEach((mode, i) => {
    const x = 176 + i * 316, y = 486;
    panel(ctx, x, y, 292, 128, 'rgba(10,18,48,0.86)');
    text(ctx, mode.name, x + 146, y + 34, 26, '#ffffff', 'center', 900);
    wrapText(ctx, mode.desc, x + 146, y + 60, 258, 16, '#bfe8ff');
    button(ctx, S, x + 56, y + 88, 180, 34, `PLAY [${i + 1}]`, () => actions.startMode(mode.id),
      ['#1fa88a', '#e85a6e', '#6a3df0'][i], 19);
  });
  // day log / best strip
  panel(ctx, 16, 14, 420, 64);
  drawCoin(ctx, 48, 46, 17, S.time);
  text(ctx, String(S.coins), 76, 47, 30, '#ffd94d', 'left', 900);
  const found = Object.keys(S.journal).length;
  text(ctx, `Journal ${found}/24 · Best ${S.best.coins}`, 170, 47, 19, '#ffffff', 'left', 800);
  button(ctx, S, 896, 14, 128, 52, 'SHOP [B]', () => actions.open('shop'), '#1fa88a', 19);
  button(ctx, S, 1036, 14, 150, 52, 'JOURNAL [J]', () => actions.open('journal'), '#6a3df0', 19);
  button(ctx, S, 1154, H - 66, 110, 52, S.muted ? 'SOUND OFF' : 'SOUND ON', () => actions.mute(), '#44579e', 17);
  text(ctx, 'Fish the cloudwater from your airship — Q/E changes the sky, H for help',
    640, 452, 21, '#ffffff', 'center', 900);
}

function wrapText(ctx, str, cx, y, maxW, size, color) {
  ctx.save();
  ctx.font = `700 ${size}px "Trebuchet MS", system-ui, sans-serif`;
  const words = str.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    if (ctx.measureText(line + ' ' + word).width > maxW && line) { lines.push(line); line = word; }
    else line = line ? line + ' ' + word : word;
  }
  if (line) lines.push(line);
  ctx.restore();
  lines.slice(0, 2).forEach((l, i) => text(ctx, l, cx, y + i * (size + 5), size, color, 'center', 700));
}

function drawCaught(ctx, S) {
  const c = S.caughtCard;
  if (!c) return;
  const r = rarityOf(c.sp);
  panel(ctx, 330, 128, 620, 330, 'rgba(12,16,52,0.92)');
  text(ctx, c.boss ? 'LEVIATHAN LANDED!' : c.isNew ? 'NEW SPECIES!' : 'CAUGHT!', 640, 172, 40, r.color, 'center', 900);
  drawFish(ctx, c.sp, 640, 268, c.boss ? 2.2 : 1.9, S.time, false, 1, false);
  text(ctx, c.sp.name, 640, 352, 36, '#ffffff', 'center', 900);
  text(ctx, `${r.label} · ${c.kg} kg · combo x${c.combo}`, 640, 390, 22, r.color, 'center', 800);
  drawCoin(ctx, 548, 426, 15, S.time);
  text(ctx, `+${c.coins} coins${c.contractCoins ? `  +${c.contractCoins} contract bonus` : ''}`,
    640, 427, 24, '#ffd94d', 'center', 900);
  // day log at the side: what the day was worth so far
  panel(ctx, 976, 128, 288, 330);
  text(ctx, 'DAY LOG', 1120, 158, 24, '#ffe9a8', 'center', 900);
  text(ctx, `${S.catches} caught · ${S.totalKg.toFixed(1)} kg`, 1120, 190, 18, '#ffffff', 'center', 800);
  text(ctx, `${S.dayCoins} coins earned`, 1120, 216, 18, '#ffd94d', 'center', 800);
  S.log.forEach((entry, i) => {
    const y = 254 + i * 32;
    text(ctx, entry.name, 996, y, 16, RARITIES[entry.rarity].color, 'left', 800);
    text(ctx, `${entry.kg}kg +${entry.coins}`, 1246, y, 16, '#ffffff', 'right', 700);
  });
  text(ctx, 'Click / Space to cast again', 640, 492, 20, '#bfe8ff', 'center', 800);
}

function drawShop(ctx, S, actions) {
  ctx.fillStyle = 'rgba(4,8,30,0.55)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 90, 56, 1100, 608, 'rgba(10,16,48,0.96)');
  text(ctx, 'SKY HARBOUR SHOP', 640, 102, 40, '#ffd94d', 'center', 900);
  text(ctx, `${S.coins} coins — gear changes the cast, the bite and the fight`, 640, 141, 21, '#ffffff', 'center', 800);
  const tracks = [
    ['rod', 'RODS — wider safe zone, faster reel'],
    ['lure', 'LURES — rarer species rise'],
    ['bait', 'BAIT — faster bites, wider hook window'],
  ];
  tracks.forEach(([track, title], ti) => {
    const y = 170 + ti * 124;
    text(ctx, title, 130, y, 20, '#7dffb0', 'left', 900);
    GEAR[track].forEach((item, level) => {
      const x = 130 + level * 262;
      const owned = S.gear[track] >= level;
      const current = S.gear[track] === level;
      const next = S.gear[track] + 1 === level;
      panel(ctx, x, y + 16, 248, 96, current ? 'rgba(31,168,138,0.85)' : 'rgba(24,36,84,0.9)');
      text(ctx, item.name, x + 124, y + 38, 18, '#ffffff', 'center', 900);
      wrapText(ctx, item.desc, x + 124, y + 58, 228, 14, '#bfe8ff');
      if (current) text(ctx, 'EQUIPPED', x + 124, y + 98, 16, '#d8fff2', 'center', 900);
      else if (owned) text(ctx, 'OWNED', x + 124, y + 98, 16, '#9fb8d8', 'center', 800);
      else if (next) {
        button(ctx, S, x + 54, y + 82, 140, 27, `BUY ${item.cost}`, () => actions.buy(track),
          S.coins >= item.cost ? '#e85a6e' : '#5a628a', 17);
      } else text(ctx, `${item.cost} coins`, x + 124, y + 98, 16, '#ffd94d', 'center', 800);
    });
  });
  // contracts strip
  const cy = 170 + 3 * 124;
  text(ctx, 'HARBOUR CONTRACTS', 130, cy, 20, '#ffb8d9', 'left', 900);
  S.contracts.forEach((c, i) => {
    const x = 130 + i * 356;
    panel(ctx, x, cy + 16, 342, 62, c.done ? 'rgba(31,168,138,0.8)' : 'rgba(24,36,84,0.9)');
    text(ctx, `${c.done ? '✓ ' : ''}${c.name} — ${c.goal}`, x + 171, cy + 38, 17, '#ffffff', 'center', 900);
    text(ctx, `progress ${Math.min(c.progress, c.need)}/${c.need} · reward ${c.reward}`, x + 171, cy + 62, 15, '#ffd94d', 'center', 800);
  });
  button(ctx, S, 1006, 76, 150, 42, 'BACK [B]', () => actions.back(), '#2a4a8a', 19);
}

function drawJournal(ctx, S, actions) {
  ctx.fillStyle = 'rgba(4,8,30,0.55)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 70, 44, 1140, 632, 'rgba(10,16,48,0.96)');
  const found = Object.keys(S.journal).length;
  text(ctx, `SPECIES JOURNAL — ${found}/24`, 640, 88, 38, '#ffd94d', 'center', 900);
  text(ctx, 'Deep water and rare skies hide the legendary ones. Lures lift rarity.',
    640, 122, 19, '#bfe8ff', 'center', 700);
  SPECIES.forEach((sp, i) => {
    const col = i % 6, row = Math.floor(i / 6);
    const x = 104 + col * 184, y = 146 + row * 118;
    const rec = S.journal[sp.id];
    panel(ctx, x, y, 172, 106, rec ? 'rgba(24,52,96,0.95)' : 'rgba(16,22,52,0.9)');
    if (rec) {
      drawFish(ctx, sp, x + 86, y + 38, 0.82, S.time + i, false, 1, false);
      text(ctx, sp.name, x + 86, y + 74, 15.5, '#ffffff', 'center', 900);
      text(ctx, `${rarityOf(sp).label} · best ${rec.bestKg}kg · x${rec.count}`,
        x + 86, y + 94, 13.5, rarityOf(sp).color, 'center', 800);
    } else {
      drawFish(ctx, sp, x + 86, y + 38, 0.82, S.time + i, false, 0.9, true);
      text(ctx, '???', x + 86, y + 74, 17, '#8fa8c8', 'center', 900);
      text(ctx, `${rarityOf(sp).label} · ${['shallow', 'mid', 'deep'][sp.depth]}`,
        x + 86, y + 94, 13.5, '#8fa8c8', 'center', 700);
    }
  });
  button(ctx, S, 556, 622, 168, 40, 'BACK [J]', () => actions.back(), '#2a4a8a', 19);
}

function drawHelp(ctx, S, actions) {
  ctx.fillStyle = 'rgba(4,8,30,0.6)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 250, 70, 780, 580, 'rgba(10,16,48,0.97)');
  text(ctx, 'HOW TO FISH THE SKY', 640, 118, 38, '#ffd94d', 'center', 900);
  const lines = [
    ['1 · AIM + CAST', 'Mouse aims. HOLD click/Space to charge, release in the gold band for a far, heavy cast.'],
    ['2 · PICK A DEPTH', 'W/S or 1/2/3 sinks the lure: shallow commons, mid rares, deep legends. Skies matter too (Q/E).'],
    ['3 · HOOK THE BITE', 'When the ! pops, click/Space fast. Better bait = wider window.'],
    ['4 · READ THE TENSION', 'HOLD to reel, release to slacken. Keep the marker in the green SAFE zone to land the fish.'],
    ['5 · SPEND + COLLECT', 'Coins buy rods, lures and bait in the shop [B]. Fill the 24-species journal [J].'],
    ['THE LEVIATHAN', 'Every 6 catches it strikes: a 3-phase fight worth 900+ coins. Bring a better rod.'],
    ['MODES', 'Endless Drift · 90s Blitz (double coins) · Contract Run (finish 3 contracts).'],
    ['KEYS', 'P pause · M mute · H help · touch works too: tap, hold, release.'],
  ];
  lines.forEach(([head, body], i) => {
    const y = 168 + i * 54;
    text(ctx, head, 300, y, 20, '#7dffb0', 'left', 900);
    wrapText(ctx, body, 700, y + 2, 560, 17, '#ffffff');
  });
  button(ctx, S, 556, 592, 168, 40, 'BACK [H]', () => actions.back(), '#2a4a8a', 19);
}

function drawResults(ctx, S, actions) {
  ctx.fillStyle = 'rgba(4,8,30,0.55)';
  ctx.fillRect(0, 0, W, H);
  const r = S.results;
  panel(ctx, 340, 110, 600, 470, 'rgba(10,16,48,0.96)');
  text(ctx, r.won ? 'CONTRACTS COMPLETE!' : 'DAY ON THE CLOUDWATER', 640, 168, 38, '#ffd94d', 'center', 900);
  text(ctx, MODES.find((m) => m.id === r.mode).name, 640, 208, 22, '#bfe8ff', 'center', 800);
  const rows = [
    ['Fish caught', String(r.catches)],
    ['Coins earned', String(r.coins)],
    ['Total weight', r.kg + ' kg'],
    ['Best combo', 'x' + r.combo],
    ['Contracts done', r.contractsDone + '/3'],
    ['Journal', Object.keys(S.journal).length + '/24 species'],
  ];
  rows.forEach(([k, v], i) => {
    const y = 262 + i * 42;
    text(ctx, k, 440, y, 22, '#bfe8ff', 'left', 800);
    text(ctx, v, 840, y, 24, '#ffffff', 'right', 900);
  });
  button(ctx, S, 420, 514, 200, 48, 'FISH AGAIN', () => actions.startMode(r.mode), '#1fa88a', 20);
  button(ctx, S, 660, 514, 200, 48, 'TITLE', () => actions.toTitle(), '#2a4a8a', 20);
}

export function render(ctx, S, particles, floaters, actions) {
  S.buttons = [];
  drawScene(ctx, S, particles, floaters);
  if (S.screen === 'title') drawTitle(ctx, S, actions);
  else if (S.screen === 'play') {
    drawHud(ctx, S, actions);
    if (S.phase === 'caught') drawCaught(ctx, S);
  } else if (S.screen === 'shop') drawShop(ctx, S, actions);
  else if (S.screen === 'journal') drawJournal(ctx, S, actions);
  else if (S.screen === 'help') drawHelp(ctx, S, actions);
  else if (S.screen === 'results') drawResults(ctx, S, actions);
}
