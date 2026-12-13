// art.js — all of the game's drawing primitives: icons, the clerk, the
// archive pests, and the flooded tower backdrop. Vector shapes only,
// no image files, so the game plays offline from its own folder.

import { W, H, PALETTE } from './config.js';

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function text(ctx, str, x, y, size, color, align = 'left', weight = '600') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

export function wrapText(ctx, str, x, y, maxWidth, lineHeight, size, color, align = 'center') {
  ctx.font = `600 ${size}px Georgia, 'Times New Roman', serif`;
  const words = str.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = trial;
  }
  if (line) lines.push(line);
  lines.forEach((l, i) => text(ctx, l, x, y + i * lineHeight, size, color, align));
  return lines.length;
}

// Small pictograms drawn with paths; used on cards, intents, map rooms,
// relics and potions so every system reads at a glance.
export function icon(ctx, name, x, y, s, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(2, s * 0.11);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const u = s / 2;
  switch (name) {
    case 'sword':
      // Blade: a long tapered diamond from lower-left to upper-right.
      ctx.beginPath();
      ctx.moveTo(-u * 0.28, u * 0.28);
      ctx.lineTo(u * 0.52, -u * 0.72);
      ctx.lineTo(u * 0.92, -u * 0.92);
      ctx.lineTo(u * 0.72, -u * 0.52);
      ctx.lineTo(u * 0.28, u * 0.28);
      ctx.closePath(); ctx.fill();
      // Crossguard and grip.
      ctx.lineWidth = Math.max(3, s * 0.16);
      ctx.beginPath(); ctx.moveTo(-u * 0.62, u * 0.05); ctx.lineTo(u * 0.05, u * 0.62); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-u * 0.3, u * 0.3); ctx.lineTo(-u * 0.78, u * 0.78); ctx.stroke();
      ctx.beginPath(); ctx.arc(-u * 0.85, u * 0.85, u * 0.16, 0, Math.PI * 2); ctx.fill();
      break;
    case 'shield':
      ctx.beginPath();
      ctx.moveTo(0, -u); ctx.lineTo(u * 0.8, -u * 0.65); ctx.lineTo(u * 0.8, u * 0.15);
      ctx.quadraticCurveTo(u * 0.8, u * 0.8, 0, u);
      ctx.quadraticCurveTo(-u * 0.8, u * 0.8, -u * 0.8, u * 0.15);
      ctx.lineTo(-u * 0.8, -u * 0.65); ctx.closePath(); ctx.fill();
      break;
    case 'flame':
      ctx.beginPath();
      ctx.moveTo(0, -u);
      ctx.quadraticCurveTo(u * 0.85, -u * 0.1, u * 0.6, u * 0.55);
      ctx.quadraticCurveTo(u * 0.35, u, 0, u);
      ctx.quadraticCurveTo(-u * 0.6, u, -u * 0.65, u * 0.4);
      ctx.quadraticCurveTo(-u * 0.7, -u * 0.2, -u * 0.15, -u * 0.45);
      ctx.quadraticCurveTo(-u * 0.1, -u * 0.75, 0, -u);
      ctx.fill();
      break;
    case 'wave':
      ctx.beginPath();
      for (let i = 0; i < 3; i++) {
        const yy = -u * 0.55 + i * u * 0.55;
        ctx.moveTo(-u, yy);
        ctx.quadraticCurveTo(-u * 0.5, yy - u * 0.45, 0, yy);
        ctx.quadraticCurveTo(u * 0.5, yy + u * 0.45, u, yy);
      }
      ctx.stroke();
      break;
    case 'quill':
      ctx.beginPath();
      ctx.moveTo(-u * 0.75, u * 0.85);
      ctx.quadraticCurveTo(-u * 0.7, -u * 0.6, u * 0.8, -u * 0.9);
      ctx.quadraticCurveTo(u * 0.75, u * 0.35, -u * 0.35, u * 0.6);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath(); ctx.moveTo(-u * 0.75, u * 0.85); ctx.lineTo(u * 0.65, -u * 0.75); ctx.stroke();
      break;
    case 'bell':
      ctx.beginPath();
      ctx.moveTo(-u * 0.75, u * 0.55);
      ctx.quadraticCurveTo(-u * 0.7, -u * 0.6, 0, -u * 0.75);
      ctx.quadraticCurveTo(u * 0.7, -u * 0.6, u * 0.75, u * 0.55);
      ctx.lineTo(u * 0.9, u * 0.8); ctx.lineTo(-u * 0.9, u * 0.8);
      ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -u * 0.88, u * 0.18, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(0, u * 0.95, u * 0.2, 0, Math.PI * 2); ctx.fill();
      break;
    case 'coin':
      ctx.beginPath(); ctx.arc(0, 0, u * 0.9, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.4)';
      ctx.beginPath(); ctx.arc(0, 0, u * 0.58, 0, Math.PI * 2); ctx.stroke();
      break;
    case 'heart':
      ctx.beginPath();
      ctx.moveTo(0, u * 0.85);
      ctx.quadraticCurveTo(-u * 1.05, -u * 0.05, -u * 0.55, -u * 0.7);
      ctx.quadraticCurveTo(-u * 0.15, -u * 1.0, 0, -u * 0.45);
      ctx.quadraticCurveTo(u * 0.15, -u * 1.0, u * 0.55, -u * 0.7);
      ctx.quadraticCurveTo(u * 1.05, -u * 0.05, 0, u * 0.85);
      ctx.fill();
      break;
    case 'page':
      rr(ctx, -u * 0.65, -u * 0.9, u * 1.3, u * 1.8, u * 0.15); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.45)';
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(-u * 0.4, -u * 0.45 + i * u * 0.45);
        ctx.lineTo(u * 0.4, -u * 0.45 + i * u * 0.45);
        ctx.stroke();
      }
      break;
    case 'book':
      rr(ctx, -u * 0.8, -u * 0.75, u * 1.6, u * 1.5, u * 0.12); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath(); ctx.moveTo(0, -u * 0.75); ctx.lineTo(0, u * 0.75); ctx.stroke();
      break;
    case 'stone':
      ctx.beginPath();
      ctx.moveTo(-u * 0.85, u * 0.6); ctx.lineTo(-u * 0.5, -u * 0.7);
      ctx.lineTo(u * 0.35, -u * 0.9); ctx.lineTo(u * 0.9, -u * 0.1);
      ctx.lineTo(u * 0.7, u * 0.65); ctx.closePath(); ctx.fill();
      break;
    case 'shell':
      ctx.beginPath();
      ctx.arc(0, u * 0.35, u * 0.95, Math.PI, 0);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.4)';
      for (const a of [-0.9, -0.45, 0, 0.45, 0.9]) {
        ctx.beginPath(); ctx.moveTo(0, u * 0.35);
        ctx.lineTo(Math.sin(a) * u * 0.95, u * 0.35 - Math.cos(a) * u * 0.95); ctx.stroke();
      }
      break;
    case 'flask':
      ctx.beginPath();
      ctx.moveTo(-u * 0.28, -u * 0.95); ctx.lineTo(u * 0.28, -u * 0.95);
      ctx.lineTo(u * 0.28, -u * 0.35);
      ctx.quadraticCurveTo(u * 0.95, u * 0.25, u * 0.7, u * 0.75);
      ctx.quadraticCurveTo(u * 0.45, u * 1.0, 0, u * 1.0);
      ctx.quadraticCurveTo(-u * 0.45, u * 1.0, -u * 0.7, u * 0.75);
      ctx.quadraticCurveTo(-u * 0.95, u * 0.25, -u * 0.28, -u * 0.35);
      ctx.closePath(); ctx.fill();
      break;
    case 'stamp':
      rr(ctx, -u * 0.85, u * 0.35, u * 1.7, u * 0.55, u * 0.1); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-u * 0.3, u * 0.35); ctx.lineTo(-u * 0.18, -u * 0.35);
      ctx.arc(0, -u * 0.55, u * 0.38, Math.PI, 0);
      ctx.lineTo(u * 0.3, u * 0.35); ctx.closePath(); ctx.fill();
      break;
    case 'needle':
      ctx.beginPath(); ctx.moveTo(-u * 0.8, u * 0.8); ctx.lineTo(u * 0.85, -u * 0.85); ctx.stroke();
      ctx.beginPath(); ctx.arc(u * 0.62, -u * 0.62, u * 0.22, 0, Math.PI * 2); ctx.stroke();
      break;
    case 'moth':
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(side * u * 0.55, -u * 0.25, u * 0.6, u * 0.38, side * 0.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(side * u * 0.45, u * 0.4, u * 0.45, u * 0.3, side * -0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.beginPath(); ctx.ellipse(0, 0, u * 0.22, u * 0.8, 0, 0, Math.PI * 2); ctx.fill();
      break;
    case 'skull':
      ctx.beginPath(); ctx.arc(0, -u * 0.15, u * 0.8, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
      rr(ctx, -u * 0.45, u * 0.25, u * 0.9, u * 0.6, u * 0.15); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.75)';
      ctx.beginPath(); ctx.arc(-u * 0.32, -u * 0.1, u * 0.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(u * 0.32, -u * 0.1, u * 0.2, 0, Math.PI * 2); ctx.fill();
      break;
    case 'chest':
      rr(ctx, -u * 0.95, -u * 0.25, u * 1.9, u * 1.05, u * 0.12); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -u * 0.25, u * 0.95, Math.PI, 0); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      rr(ctx, -u * 0.16, -u * 0.35, u * 0.32, u * 0.55, u * 0.08); ctx.fill();
      break;
    case 'spiral':
      ctx.beginPath();
      for (let a = 0; a < Math.PI * 5; a += 0.25) {
        const r = (a / (Math.PI * 5)) * u * 0.95;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (a === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
      break;
    case 'arrow-up':
      ctx.beginPath();
      ctx.moveTo(0, -u); ctx.lineTo(u * 0.65, -u * 0.1); ctx.lineTo(u * 0.25, -u * 0.1);
      ctx.lineTo(u * 0.25, u); ctx.lineTo(-u * 0.25, u); ctx.lineTo(-u * 0.25, -u * 0.1);
      ctx.lineTo(-u * 0.65, -u * 0.1); ctx.closePath(); ctx.fill();
      break;
    case 'plus':
      ctx.beginPath();
      ctx.moveTo(-u * 0.28, -u); ctx.lineTo(u * 0.28, -u); ctx.lineTo(u * 0.28, -u * 0.28);
      ctx.lineTo(u, -u * 0.28); ctx.lineTo(u, u * 0.28); ctx.lineTo(u * 0.28, u * 0.28);
      ctx.lineTo(u * 0.28, u); ctx.lineTo(-u * 0.28, u); ctx.lineTo(-u * 0.28, u * 0.28);
      ctx.lineTo(-u, u * 0.28); ctx.lineTo(-u, -u * 0.28); ctx.lineTo(-u * 0.28, -u * 0.28);
      ctx.closePath(); ctx.fill();
      break;
    default:
      ctx.beginPath(); ctx.arc(0, 0, u * 0.7, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// The flooded archive: shelves of drowned books, hanging lanterns, a
// reflective floor, and the great bell silhouetted far above.
export function backdrop(ctx, t, mood = 'battle') {
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, mood === 'boss' ? '#1a1226' : '#101728');
  grad.addColorStop(0.62, '#16203a');
  grad.addColorStop(1, '#0a0f1e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Far bell silhouette in the tower shaft.
  ctx.save();
  ctx.globalAlpha = mood === 'boss' ? 0.5 : 0.28;
  ctx.fillStyle = '#05070f';
  icon(ctx, 'bell', W / 2, 120, 300, '#05070f');
  ctx.fillRect(W / 2 - 3, 0, 6, 40);
  ctx.restore();

  // Bookshelves left and right, books as coloured spines.
  for (const sideX of [0, W - 150]) {
    ctx.fillStyle = '#0d1322';
    ctx.fillRect(sideX, 60, 150, 440);
    for (let shelf = 0; shelf < 5; shelf++) {
      const sy = 92 + shelf * 86;
      ctx.fillStyle = '#1d2745';
      ctx.fillRect(sideX, sy + 58, 150, 8);
      let bx = sideX + 8;
      let n = shelf * 7 + (sideX ? 3 : 0);
      while (bx < sideX + 132) {
        const bw = 10 + ((n * 37) % 12);
        const bh = 38 + ((n * 53) % 18);
        const hues = ['#3d4a73', '#5a3d4d', '#33544e', '#5c4a2a', '#443a66'];
        ctx.fillStyle = hues[n % hues.length];
        ctx.fillRect(bx, sy + 58 - bh, bw, bh);
        bx += bw + 3;
        n += 1;
      }
    }
  }

  // Hanging lanterns with a gentle sway.
  for (let i = 0; i < 5; i++) {
    const lx = 230 + i * 205 + Math.sin(t / 1600 + i * 1.7) * 7;
    const ly = 96 + (i % 2) * 34;
    ctx.strokeStyle = 'rgba(160,170,200,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(lx, 54); ctx.lineTo(lx, ly - 16); ctx.stroke();
    const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 72);
    glow.addColorStop(0, 'rgba(255,196,107,0.5)');
    glow.addColorStop(1, 'rgba(255,196,107,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(lx, ly, 72, 0, Math.PI * 2); ctx.fill();
    icon(ctx, 'flame', lx, ly, 26, PALETTE.emberHot);
  }

  // Flooded floor with light streaks.
  const floorY = 456;
  const floor = ctx.createLinearGradient(0, floorY, 0, H);
  floor.addColorStop(0, '#1b2b4d');
  floor.addColorStop(1, '#0a1122');
  ctx.fillStyle = floor;
  ctx.fillRect(0, floorY, W, H - floorY);
  ctx.strokeStyle = 'rgba(120,180,220,0.22)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const yy = floorY + 12 + i * 8;
    const xx = ((i * 173) % W) + Math.sin(t / 900 + i) * 14;
    ctx.beginPath(); ctx.moveTo(xx, yy); ctx.lineTo(xx + 44 + (i % 4) * 18, yy); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,196,107,0.13)';
  ctx.beginPath(); ctx.ellipse(W / 2, floorY + 26, 520, 26, 0, 0, Math.PI * 2); ctx.fill();
}

function shadow(ctx, x, y, rx) {
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.beginPath(); ctx.ellipse(x, y, rx, rx * 0.22, 0, 0, Math.PI * 2); ctx.fill();
}

// The clerk: hooded, lantern in one hand, the great ledger under one arm.
export function clerkFigure(ctx, x, groundY, t, hurt = 0) {
  const bob = Math.sin(t / 520) * 3;
  const y = groundY + bob;
  shadow(ctx, x, groundY + 8, 62);
  ctx.save();
  ctx.translate(x, y);
  // Robe.
  const robe = ctx.createLinearGradient(0, -190, 0, 0);
  robe.addColorStop(0, hurt > 0.4 ? '#7a3a4a' : '#2e4a6b');
  robe.addColorStop(1, '#16273f');
  ctx.fillStyle = robe;
  ctx.beginPath();
  ctx.moveTo(-46, 0);
  ctx.quadraticCurveTo(-52, -110, -26, -158);
  ctx.quadraticCurveTo(0, -176, 26, -158);
  ctx.quadraticCurveTo(52, -110, 46, 0);
  ctx.quadraticCurveTo(0, 12, -46, 0);
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-38, -18); ctx.quadraticCurveTo(0, -6, 38, -18); ctx.stroke();
  // Hood and face in shadow, two ember eyes.
  ctx.fillStyle = '#1c3350';
  ctx.beginPath(); ctx.arc(0, -168, 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#0a0f1c';
  ctx.beginPath(); ctx.ellipse(0, -164, 22, 26, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.emberHot;
  ctx.beginPath(); ctx.arc(-8, -168, 3.2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(8, -168, 3.2, 0, Math.PI * 2); ctx.fill();
  // Ledger under the left arm.
  ctx.save();
  ctx.translate(-52, -96); ctx.rotate(-0.22);
  ctx.fillStyle = '#6b2f2f';
  rr(ctx, -30, -40, 60, 80, 6); ctx.fill();
  ctx.fillStyle = PALETTE.parchment;
  rr(ctx, -24, -34, 48, 68, 4); ctx.fill();
  icon(ctx, 'bell', 0, 0, 34, '#8a6a2a');
  ctx.restore();
  // Lantern arm, raised toward the enemies.
  const sway = Math.sin(t / 700) * 5;
  ctx.strokeStyle = '#2e4a6b';
  ctx.lineWidth = 15;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(30, -128); ctx.quadraticCurveTo(72, -118, 84, -88 + sway); ctx.stroke();
  const lx = 88;
  const ly = -76 + sway;
  const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 66);
  glow.addColorStop(0, 'rgba(255,170,80,0.55)');
  glow.addColorStop(1, 'rgba(255,170,80,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(lx, ly, 66, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c9a24d';
  ctx.lineWidth = 3;
  rr(ctx, lx - 15, ly - 20, 30, 40, 6); ctx.stroke();
  icon(ctx, 'flame', lx, ly, 26, PALETTE.ember);
  ctx.restore();
}

// Enemy figures, one silhouette per pest. `s` scales a ~170px tall figure.
export function enemyFigure(ctx, art, x, groundY, s, t, flash = 0, lunge = 0) {
  const bob = Math.sin(t / 460 + x) * 4;
  const lx = x - lunge * 34;
  shadow(ctx, x, groundY + 8, 58 * s);
  ctx.save();
  ctx.translate(lx, groundY + bob);
  ctx.scale(s, s);
  const body = (color) => (flash > 0.35 ? '#f2ead8' : color);
  const eye = (ex, ey, r = 4) => {
    ctx.fillStyle = '#ffd97a';
    ctx.beginPath(); ctx.arc(ex, ey, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#14100a';
    ctx.beginPath(); ctx.arc(ex - 1, ey, r * 0.45, 0, Math.PI * 2); ctx.fill();
  };
  switch (art) {
    case 'moth': case 'brood': {
      const flap = Math.sin(t / 90 + x) * 0.35;
      for (const side of [-1, 1]) {
        ctx.save(); ctx.rotate(side * (0.5 + flap));
        ctx.fillStyle = body(art === 'brood' ? '#6b4a8a' : '#8a7a5c');
        ctx.beginPath(); ctx.ellipse(side * 52, -118, 58, 34, side * 0.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(20,16,30,0.5)';
        ctx.beginPath(); ctx.ellipse(side * 62, -126, 20, 13, side * 0.5, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        ctx.save(); ctx.rotate(side * (-0.25 - flap * 0.6));
        ctx.fillStyle = body('#5c4f3d');
        ctx.beginPath(); ctx.ellipse(side * 42, -62, 44, 26, side * -0.4, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = body('#3d3428');
      ctx.beginPath(); ctx.ellipse(0, -88, 24, 62, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -148, 22, 0, Math.PI * 2); ctx.fill();
      eye(-8, -152, 5); eye(8, -152, 5);
      ctx.strokeStyle = '#3d3428'; ctx.lineWidth = 4;
      for (const side of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(side * 8, -166);
        ctx.quadraticCurveTo(side * 30, -196, side * 44, -188); ctx.stroke();
      }
      break;
    }
    case 'rat': {
      ctx.fillStyle = body('#5c5a66');
      ctx.beginPath(); ctx.ellipse(0, -52, 66, 44, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(-58, -78, 34, 26, -0.3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(-44, -108, 15, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#a87a8a';
      ctx.beginPath(); ctx.arc(-44, -108, 8, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#a87a8a'; ctx.lineWidth = 7; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(62, -40);
      ctx.quadraticCurveTo(116, -26 + Math.sin(t / 300) * 8, 128, -74); ctx.stroke();
      eye(-66, -84, 5);
      ctx.fillStyle = '#e8dcc0';
      ctx.beginPath(); ctx.moveTo(-88, -66); ctx.lineTo(-78, -66); ctx.lineTo(-84, -50); ctx.fill();
      icon(ctx, 'coin', -30, -34, 30, PALETTE.gold);
      break;
    }
    case 'imp': {
      ctx.fillStyle = body('#7a4a2a');
      ctx.beginPath(); ctx.ellipse(0, -62, 40, 58, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e8dcc0';
      ctx.beginPath(); ctx.ellipse(0, -96, 30, 26, 0, 0, Math.PI * 2); ctx.fill();
      const flicker = 1 + Math.sin(t / 70 + x) * 0.16;
      icon(ctx, 'flame', 0, -146, 58 * flicker, PALETTE.ember);
      icon(ctx, 'flame', 0, -140, 30 * flicker, PALETTE.emberHot);
      eye(-11, -100, 5); eye(11, -100, 5);
      ctx.strokeStyle = '#7a4a2a'; ctx.lineWidth = 12; ctx.lineCap = 'round';
      for (const side of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(side * 34, -84);
        ctx.quadraticCurveTo(side * 66, -66, side * 58, -34); ctx.stroke();
      }
      break;
    }
    case 'wraith': {
      ctx.fillStyle = body('rgba(140,160,220,0.82)');
      ctx.beginPath();
      ctx.moveTo(-42, 0);
      ctx.quadraticCurveTo(-50, -120, -24, -162);
      ctx.quadraticCurveTo(0, -184, 24, -162);
      ctx.quadraticCurveTo(50, -120, 42, 0);
      for (let i = 0; i < 5; i++) {
        ctx.quadraticCurveTo(34 - i * 17, -22 - ((i * 29) % 16), 25 - i * 17, 0);
      }
      ctx.fill();
      ctx.fillStyle = '#0d1428';
      ctx.beginPath(); ctx.ellipse(0, -150, 20, 26, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#9be8ff';
      ctx.beginPath(); ctx.arc(-8, -154, 3.6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(8, -154, 3.6, 0, Math.PI * 2); ctx.fill();
      icon(ctx, 'page', 40, -84, 44, '#cfd8f2');
      break;
    }
    case 'golem': {
      ctx.fillStyle = body('#5a6274');
      rr(ctx, -52, -168, 104, 118, 14); ctx.fill();
      ctx.fillStyle = body('#454d5e');
      rr(ctx, -66, -196, 132, 40, 10); ctx.fill();
      ctx.fillStyle = '#c9a24d';
      rr(ctx, -66, -162, 132, 8, 3); ctx.fill();
      eye(-20, -138, 6); eye(20, -138, 6);
      ctx.strokeStyle = '#39404f'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(-30, -104); ctx.lineTo(30, -104); ctx.stroke();
      ctx.fillStyle = body('#4a5264');
      rr(ctx, -88, -150, 34, 96, 14); ctx.fill();
      rr(ctx, 54, -150, 34, 96, 14); ctx.fill();
      rr(ctx, -44, -52, 34, 52, 8); ctx.fill();
      rr(ctx, 10, -52, 34, 52, 8); ctx.fill();
      icon(ctx, 'stamp', 0, -76, 40, 'rgba(233,180,76,0.85)');
      break;
    }
    case 'serpent': {
      ctx.strokeStyle = body('#3f7a5e');
      ctx.lineWidth = 34; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(58, -6);
      ctx.quadraticCurveTo(-30, -16, -6, -64);
      ctx.quadraticCurveTo(16, -108, -16, -140);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(232,220,192,0.5)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(48, -14);
      ctx.quadraticCurveTo(-18, -26, 2, -68);
      ctx.stroke();
      ctx.fillStyle = body('#4c8a6a');
      ctx.beginPath(); ctx.ellipse(-24, -152, 34, 24, -0.35, 0, Math.PI * 2); ctx.fill();
      eye(-38, -160, 5);
      ctx.strokeStyle = '#e5534b'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-56, -144); ctx.lineTo(-80, -138); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-80, -138); ctx.lineTo(-88, -128); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-80, -138); ctx.lineTo(-90, -146); ctx.stroke();
      icon(ctx, 'quill', 30, -96, 46, '#e8dcc0');
      break;
    }
    case 'knight': {
      ctx.fillStyle = body('#6b7286');
      ctx.beginPath();
      ctx.moveTo(-44, 0); ctx.lineTo(-38, -120); ctx.lineTo(38, -120); ctx.lineTo(44, 0);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = body('#8a92a8');
      rr(ctx, -30, -196, 60, 82, 16); ctx.fill();
      ctx.fillStyle = '#141a2c';
      rr(ctx, -24, -168, 48, 12, 5); ctx.fill();
      ctx.fillStyle = '#ffd97a';
      ctx.beginPath(); ctx.arc(-10, -162, 3.4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(10, -162, 3.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#a63d3d';
      ctx.beginPath();
      ctx.moveTo(0, -196); ctx.quadraticCurveTo(52, -188, 62, -140);
      ctx.quadraticCurveTo(30, -158, 4, -168); ctx.closePath(); ctx.fill();
      // Tower shield with a stamp sigil, and a ledger-blade.
      ctx.fillStyle = body('#4c5a78');
      ctx.beginPath();
      ctx.moveTo(-96, -158); ctx.lineTo(-38, -158); ctx.lineTo(-38, -62);
      ctx.quadraticCurveTo(-38, -22, -67, -6);
      ctx.quadraticCurveTo(-96, -22, -96, -62);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 4; ctx.stroke();
      icon(ctx, 'stamp', -67, -92, 48, PALETTE.gold);
      ctx.save(); ctx.translate(58, -104); ctx.rotate(0.5);
      icon(ctx, 'sword', 0, 0, 104, '#cfd8f2');
      ctx.restore();
      break;
    }
    case 'bell': {
      const sway = Math.sin(t / 1100) * 0.045;
      ctx.rotate(sway);
      ctx.strokeStyle = '#8a6a2a'; ctx.lineWidth = 9;
      ctx.beginPath(); ctx.moveTo(0, -330); ctx.lineTo(0, -238); ctx.stroke();
      const bellGrad = ctx.createLinearGradient(-110, -240, 110, -20);
      bellGrad.addColorStop(0, flash > 0.35 ? '#f2ead8' : '#7a5f26');
      bellGrad.addColorStop(0.5, flash > 0.35 ? '#f2ead8' : '#c9a24d');
      bellGrad.addColorStop(1, flash > 0.35 ? '#f2ead8' : '#5c4718');
      ctx.fillStyle = bellGrad;
      ctx.beginPath();
      ctx.moveTo(-104, -34);
      ctx.quadraticCurveTo(-98, -190, -44, -232);
      ctx.quadraticCurveTo(0, -252, 44, -232);
      ctx.quadraticCurveTo(98, -190, 104, -34);
      ctx.lineTo(122, -6); ctx.lineTo(-122, -6);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(60,44,10,0.7)'; ctx.lineWidth = 5;
      for (const yy of [-196, -150, -66]) {
        ctx.beginPath(); ctx.moveTo(-92, yy); ctx.quadraticCurveTo(0, yy + 18, 92, yy); ctx.stroke();
      }
      // A drowned face in the bronze.
      ctx.fillStyle = '#241a08';
      ctx.beginPath(); ctx.ellipse(-34, -152, 15, 22, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(34, -152, 15, 22, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#9be8ff';
      ctx.beginPath(); ctx.arc(-34, -156, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(34, -156, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#241a08'; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.arc(0, -96, 30, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
      // Water pouring from the rim.
      ctx.strokeStyle = 'rgba(120,200,230,0.55)'; ctx.lineWidth = 5;
      for (const xx of [-96, -58, 58, 96]) {
        ctx.beginPath(); ctx.moveTo(xx, -14);
        ctx.quadraticCurveTo(xx + Math.sin(t / 240 + xx) * 5, 26, xx, 58); ctx.stroke();
      }
      ctx.fillStyle = '#3d2f10';
      ctx.beginPath(); ctx.arc(0, 8, 17, 0, Math.PI * 2); ctx.fill();
      break;
    }
    default: {
      ctx.fillStyle = body('#5c4a66');
      ctx.beginPath(); ctx.ellipse(0, -80, 52, 80, 0, 0, Math.PI * 2); ctx.fill();
      eye(-16, -110, 6); eye(16, -110, 6);
    }
  }
  ctx.restore();
}
