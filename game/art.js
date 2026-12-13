// art.js — all canvas painting: skies, cloudwater sea, airship, angler,
// and a silhouette painter for every fish kind. No image assets anywhere.

export const W = 1280;
export const H = 720;
export const SEA_Y = 330; // cloudwater surface line

function grad(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [t, c] of stops) g.addColorStop(t, c);
  return g;
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function panel(ctx, x, y, w, h, fill) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,20,0.45)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  roundRect(ctx, x, y, w, h, 16);
  ctx.fillStyle = fill || 'rgba(10,18,48,0.82)';
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(160,230,255,0.55)';
  ctx.stroke();
  ctx.restore();
}

export function text(ctx, str, x, y, size, color, align, weight) {
  ctx.save();
  ctx.font = `${weight || 700} ${size}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,30,0.65)';
  ctx.shadowBlur = 6;
  ctx.fillStyle = color || '#ffffff';
  ctx.fillText(str, x, y);
  ctx.restore();
}

export function drawSky(ctx, sky, t, lightning) {
  ctx.fillStyle = grad(ctx, 0, 0, 0, SEA_Y + 40, [[0, sky.top], [0.55, sky.mid], [1, sky.low]]);
  ctx.fillRect(0, 0, W, SEA_Y + 40);
  // stars
  if (sky.stars > 0) {
    ctx.save();
    for (let i = 0; i < 130; i++) {
      const x = (i * 173.3) % W;
      const y = (i * 97.7) % (SEA_Y - 30);
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.3 + i * 1.7));
      ctx.globalAlpha = sky.stars * tw;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x, y, i % 7 === 0 ? 3 : 2, i % 7 === 0 ? 3 : 2);
    }
    ctx.restore();
  }
  // sun / moon disc with halo
  const sunX = 1050, sunY = 118;
  const halo = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 190);
  halo.addColorStop(0, sky.sun);
  halo.addColorStop(0.25, 'rgba(255,240,200,0.35)');
  halo.addColorStop(1, 'rgba(255,240,200,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.beginPath();
  ctx.arc(sunX, sunY, 44, 0, Math.PI * 2);
  ctx.fillStyle = sky.sun;
  ctx.fill();
  // aurora ribbons
  if (sky.aurora > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let band = 0; band < 3; band++) {
      ctx.beginPath();
      for (let x = -40; x <= W + 40; x += 32) {
        const y = 60 + band * 46 + Math.sin(x * 0.006 + t * 0.7 + band * 1.9) * 34
          + Math.sin(x * 0.017 - t * 1.1) * 12;
        if (x === -40) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.lineWidth = 34 - band * 7;
      ctx.strokeStyle = ['rgba(40,255,170,0.20)', 'rgba(60,200,255,0.16)', 'rgba(190,90,255,0.15)'][band];
      ctx.globalAlpha = sky.aurora;
      ctx.stroke();
    }
    ctx.restore();
  }
  // distant floating islets
  drawIslet(ctx, 880, 210, 0.8, sky, t);
  drawIslet(ctx, 560, 150, 0.55, sky, t + 2);
  drawIslet(ctx, 1180, 262, 0.65, sky, t + 4);
  if (lightning > 0) {
    ctx.save();
    ctx.globalAlpha = lightning * 0.5;
    ctx.fillStyle = '#eaf2ff';
    ctx.fillRect(0, 0, W, SEA_Y);
    ctx.restore();
  }
}

function drawIslet(ctx, x, y, s, sky, t) {
  const bob = Math.sin(t * 0.6 + x) * 5;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(s, s);
  ctx.fillStyle = sky.cloudShadow;
  ctx.beginPath();
  ctx.moveTo(-90, 0); ctx.lineTo(90, 0); ctx.lineTo(28, 58); ctx.lineTo(-30, 58);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = sky.cloud;
  ctx.beginPath(); ctx.ellipse(0, -4, 96, 22, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2e7d5b';
  ctx.beginPath(); ctx.ellipse(0, -12, 78, 15, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5a3a22';
  ctx.fillRect(-4, -52, 8, 42);
  ctx.fillStyle = '#37b06e';
  ctx.beginPath(); ctx.arc(0, -64, 27, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#57d68d';
  ctx.beginPath(); ctx.arc(-14, -76, 17, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawCloud(ctx, x, y, s, color, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, 74 * s, 24 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x - 44 * s, y + 7 * s, 46 * s, 17 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 48 * s, y + 6 * s, 52 * s, 19 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 4 * s, y - 15 * s, 44 * s, 20 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawSea(ctx, sky, t) {
  ctx.fillStyle = grad(ctx, 0, SEA_Y, 0, H, [[0, sky.seaTop], [0.35, sky.seaMid], [1, sky.seaDeep]]);
  ctx.fillRect(0, SEA_Y, W, H - SEA_Y);
  // light shafts under the surface
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6; i++) {
    const x = 420 + i * 150 + Math.sin(t * 0.4 + i * 2.1) * 26;
    ctx.beginPath();
    ctx.moveTo(x, SEA_Y);
    ctx.lineTo(x + 54, SEA_Y);
    ctx.lineTo(x + 130, H);
    ctx.lineTo(x + 10, H);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.fill();
  }
  ctx.restore();
  // depth bands
  ctx.save();
  ctx.setLineDash([10, 12]);
  ctx.strokeStyle = 'rgba(255,255,255,0.20)';
  ctx.lineWidth = 2;
  for (const y of [SEA_Y + 105, SEA_Y + 215]) {
    ctx.beginPath(); ctx.moveTo(330, y); ctx.lineTo(W - 16, y); ctx.stroke();
  }
  ctx.restore();
  text(ctx, 'SHALLOW', W - 26, SEA_Y + 52, 15, 'rgba(255,255,255,0.75)', 'right', 800);
  text(ctx, 'MID', W - 26, SEA_Y + 160, 15, 'rgba(255,255,255,0.75)', 'right', 800);
  text(ctx, 'DEEP', W - 26, SEA_Y + 272, 15, 'rgba(255,255,255,0.75)', 'right', 800);
  // rolling surface waves + foam
  for (let layer = 0; layer < 3; layer++) {
    ctx.beginPath();
    const base = SEA_Y + layer * 13;
    for (let x = 0; x <= W; x += 16) {
      const y = base + Math.sin(x * 0.02 + t * (1.6 + layer * 0.5) + layer * 2) * (5 - layer);
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.lineWidth = layer === 0 ? 5 : 3;
    ctx.strokeStyle = layer === 0 ? sky.foam : 'rgba(255,255,255,0.28)';
    ctx.stroke();
  }
  // drifting foam caps
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 26; i++) {
    const x = ((i * 211 + t * (14 + (i % 5) * 6)) % (W + 80)) - 40;
    const y = SEA_Y + 16 + (i * 53) % 300;
    ctx.beginPath();
    ctx.ellipse(x, y, 16 + (i % 4) * 7, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// The hero: a little airship with a balloon, wooden deck and the angler.
// rodAngle bends with tension; returns the rod tip position.
export function drawAirship(ctx, t, rodBend, castSwing) {
  const bob = Math.sin(t * 0.9) * 6;
  const x = 168, deckY = 284 + bob;
  ctx.save();
  ctx.translate(x, deckY);
  // balloon
  const balloon = grad(ctx, -120, -250, 120, -90, [[0, '#ff8a5a'], [0.5, '#e84a6e'], [1, '#8a2a7e']]);
  ctx.beginPath();
  ctx.ellipse(0, -152, 118, 74, 0, 0, Math.PI * 2);
  ctx.fillStyle = balloon;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.20)';
  for (const sx of [-84, -28, 28, 84]) ctx.fillRect(sx - 13, -260, 26, 190);
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath(); ctx.ellipse(-52, -205, 44, 22, -0.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(60,10,50,0.55)';
  ctx.beginPath(); ctx.ellipse(0, -152, 118, 74, 0, 0, Math.PI * 2); ctx.stroke();
  // rigging
  ctx.strokeStyle = 'rgba(40,20,40,0.8)';
  ctx.lineWidth = 2.5;
  for (const [bx, dx] of [[-96, -92], [-38, -52], [38, 52], [96, 92]]) {
    ctx.beginPath(); ctx.moveTo(bx, -92); ctx.lineTo(dx, -6); ctx.stroke();
  }
  // hull / deck
  ctx.beginPath();
  ctx.moveTo(-118, 0); ctx.lineTo(128, 0); ctx.lineTo(96, 44); ctx.lineTo(-78, 44);
  ctx.closePath();
  ctx.fillStyle = grad(ctx, 0, 0, 0, 46, [[0, '#a86a38'], [1, '#6e3f1c']]);
  ctx.fill();
  ctx.strokeStyle = '#4a2a10'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#c98a4a';
  ctx.fillRect(-122, -10, 254, 13);
  ctx.strokeStyle = 'rgba(74,42,16,0.7)'; ctx.lineWidth = 2;
  for (let px = -100; px <= 110; px += 30) {
    ctx.beginPath(); ctx.moveTo(px, 2); ctx.lineTo(px - 6, 42); ctx.stroke();
  }
  // portholes + lantern + crate of fish + barrel
  for (const px of [-58, -8, 42]) {
    ctx.beginPath(); ctx.arc(px, 22, 10, 0, Math.PI * 2);
    ctx.fillStyle = '#ffe9a8'; ctx.fill();
    ctx.strokeStyle = '#4a2a10'; ctx.stroke();
  }
  ctx.fillStyle = '#7a4a22'; ctx.fillRect(-112, -42, 44, 34);
  ctx.strokeStyle = '#4a2a10'; ctx.strokeRect(-112, -42, 44, 34);
  ctx.fillStyle = '#8fd8ff';
  ctx.beginPath(); ctx.ellipse(-90, -46, 17, 7, -0.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a5a2e';
  ctx.beginPath(); ctx.ellipse(-128, -24, 15, 24, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#4a2a10'; ctx.stroke();
  // pennant flag
  ctx.strokeStyle = '#3a2410'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-118, -10); ctx.lineTo(-118, -64); ctx.stroke();
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  const wave = Math.sin(t * 6) * 4;
  ctx.moveTo(-118, -64); ctx.lineTo(-82, -56 + wave); ctx.lineTo(-118, -46);
  ctx.closePath(); ctx.fill();
  // the angler: big, readable, yellow raincoat + hat
  const ax = 62, ay = -10;
  ctx.strokeStyle = '#26304e'; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(ax - 4, ay - 34); ctx.lineTo(ax - 12, ay); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax + 8, ay - 34); ctx.lineTo(ax + 18, ay); ctx.stroke();
  ctx.fillStyle = '#ffb81e';
  roundRect(ctx, ax - 21, ay - 86, 44, 56, 14); ctx.fill();
  ctx.fillStyle = '#f08c00';
  ctx.fillRect(ax - 21, ay - 44, 44, 9);
  ctx.beginPath(); ctx.arc(ax + 2, ay - 104, 20, 0, Math.PI * 2);
  ctx.fillStyle = '#f2b98a'; ctx.fill();
  ctx.fillStyle = '#e84a6e';
  ctx.beginPath(); ctx.ellipse(ax + 2, ay - 118, 31, 9, 0, 0, Math.PI * 2); ctx.fill();
  roundRect(ctx, ax - 17, ay - 140, 38, 26, 9); ctx.fill();
  ctx.fillStyle = '#26304e';
  ctx.beginPath(); ctx.arc(ax + 12, ay - 104, 3.2, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#a85a2e'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(ax + 10, ay - 96, 7, 0.15, 1.5); ctx.stroke();
  // arms to the rod grip
  const gripX = ax + 34, gripY = ay - 62;
  ctx.strokeStyle = '#ffb81e'; ctx.lineWidth = 12;
  ctx.beginPath(); ctx.moveTo(ax + 14, ay - 74); ctx.lineTo(gripX, gripY); ctx.stroke();
  ctx.strokeStyle = '#f08c00';
  ctx.beginPath(); ctx.moveTo(ax + 10, ay - 58); ctx.lineTo(gripX - 8, gripY + 10); ctx.stroke();
  // rod: a bending quadratic, tip returned for the line
  const swing = castSwing || 0;
  const tipX = gripX + 150 - rodBend * 58 - swing * 60;
  const tipY = gripY - 96 + rodBend * 66 + swing * 40;
  ctx.strokeStyle = '#5a3418'; ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(gripX - 16, gripY + 14);
  ctx.quadraticCurveTo(gripX + 84, gripY - 78 + rodBend * 30, tipX, tipY);
  ctx.stroke();
  ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(gripX - 2, gripY + 6, 10, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
  return { x: x + tipX, y: deckY + tipY, deckY };
}

// One painter per silhouette kind. Fish faces +x; flip with scale(-1,1).
export function drawFish(ctx, sp, x, y, size, t, flip, alpha, silhouette) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale((flip ? -1 : 1) * size, size);
  ctx.globalAlpha = alpha == null ? 1 : alpha;
  const wag = Math.sin(t * 7 + x * 0.02) * 0.16;
  const body = silhouette ? 'rgba(6,16,44,0.72)' : sp.body;
  const fin = silhouette ? 'rgba(6,16,44,0.72)' : sp.fin;
  if (!silhouette) {
    ctx.shadowColor = sp.glow;
    ctx.shadowBlur = 22 * size;
  }
  const kind = sp.kind;
  ctx.fillStyle = fin;
  // tail
  ctx.save();
  ctx.translate(-34, 0);
  ctx.rotate(wag);
  ctx.beginPath();
  if (kind === 'koi' || kind === 'angel' || kind === 'guppy') {
    ctx.moveTo(0, 0); ctx.quadraticCurveTo(-34, -26, -42, -34);
    ctx.quadraticCurveTo(-26, 0, -42, 34); ctx.quadraticCurveTo(-34, 26, 0, 0);
  } else if (kind === 'whale' || kind === 'manta') {
    ctx.moveTo(0, 0); ctx.lineTo(-30, -20); ctx.lineTo(-22, 0); ctx.lineTo(-30, 20);
  } else {
    ctx.moveTo(0, 0); ctx.lineTo(-30, -22); ctx.lineTo(-24, 0); ctx.lineTo(-30, 22);
  }
  ctx.closePath(); ctx.fill();
  ctx.restore();
  // body shapes
  ctx.fillStyle = body;
  ctx.beginPath();
  if (kind === 'eel' || kind === 'dragon') {
    const sway = Math.sin(t * 5 + x * 0.03) * 8;
    ctx.moveTo(52, 0);
    ctx.quadraticCurveTo(10, -17, -34, sway - 6);
    ctx.quadraticCurveTo(-52, sway, -34, sway + 8);
    ctx.quadraticCurveTo(10, 18, 52, 0);
  } else if (kind === 'manta') {
    const flap = Math.sin(t * 4 + x * 0.02) * 10;
    ctx.moveTo(48, 0);
    ctx.quadraticCurveTo(0, -34 - flap, -46, -8);
    ctx.quadraticCurveTo(-20, 14, 0, 16);
    ctx.quadraticCurveTo(28, 12, 48, 0);
  } else if (kind === 'angel') {
    ctx.moveTo(40, 0);
    ctx.quadraticCurveTo(8, -42, -30, -34);
    ctx.quadraticCurveTo(-44, 0, -30, 38);
    ctx.quadraticCurveTo(10, 42, 40, 0);
  } else if (kind === 'whale') {
    ctx.moveTo(58, 2);
    ctx.quadraticCurveTo(30, -34, -30, -26);
    ctx.quadraticCurveTo(-52, -8, -44, 12);
    ctx.quadraticCurveTo(-6, 34, 38, 24);
    ctx.quadraticCurveTo(58, 16, 58, 2);
  } else if (kind === 'pike') {
    ctx.moveTo(64, 0);
    ctx.quadraticCurveTo(16, -15, -40, -10);
    ctx.quadraticCurveTo(-50, 0, -40, 11);
    ctx.quadraticCurveTo(18, 16, 64, 0);
  } else {
    const tall = kind === 'bream' || kind === 'perch' ? 30 : 22;
    ctx.moveTo(46, 0);
    ctx.quadraticCurveTo(12, -tall, -34, -tall * 0.55);
    ctx.quadraticCurveTo(-46, 0, -34, tall * 0.55);
    ctx.quadraticCurveTo(12, tall, 46, 0);
  }
  ctx.closePath(); ctx.fill();
  ctx.shadowBlur = 0;
  if (!silhouette) {
    // belly light + stripes / spots by kind
    ctx.save();
    ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.ellipse(6, 14, 42, 15, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = fin;
    if (kind === 'koi' || kind === 'carp') {
      ctx.beginPath(); ctx.ellipse(14, -8, 15, 10, 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(-16, 6, 11, 8, -0.3, 0, Math.PI * 2); ctx.fill();
    } else if (kind === 'perch' || kind === 'barb' || kind === 'tetra') {
      for (const sx of [-18, -2, 14]) ctx.fillRect(sx, -34, 8, 68);
    } else if (kind === 'eel' || kind === 'dragon') {
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.arc(34 - i * 14, -10 + Math.sin(t * 5 + i) * 3, 3.4, 0, Math.PI * 2);
        ctx.fillStyle = '#fff6b0'; ctx.fill();
      }
    } else {
      for (let i = 0; i < 7; i++) {
        ctx.beginPath();
        ctx.arc(-26 + (i * 37) % 62, -14 + (i * 23) % 28, 3 + (i % 3), 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fill();
      }
    }
    ctx.restore();
    // dorsal + side fins
    ctx.fillStyle = fin;
    ctx.beginPath();
    ctx.moveTo(-6, -18); ctx.quadraticCurveTo(8, -40, 24, -20); ctx.quadraticCurveTo(8, -12, -6, -18);
    ctx.closePath(); ctx.fill();
    ctx.save();
    ctx.translate(8, 8);
    ctx.rotate(0.5 + wag);
    ctx.beginPath(); ctx.ellipse(0, 10, 8, 16, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    if (kind === 'dragon') {
      ctx.strokeStyle = fin; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(44, -10); ctx.quadraticCurveTo(58, -30, 72, -34); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(40, -14); ctx.quadraticCurveTo(48, -34, 60, -44); ctx.stroke();
      ctx.fillStyle = fin;
      for (let i = 0; i < 5; i++) {
        const sx = 26 - i * 16;
        ctx.beginPath();
        ctx.moveTo(sx, -13); ctx.lineTo(sx - 6, -27); ctx.lineTo(sx - 13, -11);
        ctx.closePath(); ctx.fill();
      }
    }
    if (kind === 'whale') {
      ctx.fillStyle = 'rgba(220,245,255,0.85)';
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.arc(30 + Math.sin(t * 3 + i * 1.4) * 8, -30 - i * 9, 3.5 - i * 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // eye + mouth
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(30, -6, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#101830';
    ctx.beginPath(); ctx.arc(31.5, -6, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(16,24,48,0.75)'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(42, 3, 6, 0.3, 1.9); ctx.stroke();
  }
  ctx.restore();
}

export function drawCoin(ctx, x, y, r, t) {
  const squish = Math.abs(Math.cos(t * 4 + x * 0.05)) * 0.7 + 0.3;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(squish, 1);
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = '#ffd94d'; ctx.fill();
  ctx.lineWidth = 2.5; ctx.strokeStyle = '#b8860b'; ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2);
  ctx.strokeStyle = '#e8a812'; ctx.stroke();
  ctx.restore();
}
