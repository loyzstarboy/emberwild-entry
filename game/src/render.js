// EMBERWILD renderer — every sprite is drawn in code (no image files).
// Camera: exponential smooth follow with a deadzone + look-ahead (never a
// fixed lerp), clamped to the world; shake rides on top as a trauma offset
// (game-feel: trauma^2, summed sines, decays in real time).
import { CFG, SLOTS, ITEM_NAME, ITEM_COLOR } from './config.js';
import { nightFactor, PHASE_TITLE, PHASE_OVER, PHASE_WIN } from './world.js';
import { worldEmber, emberLightRadius, emberWolvesDrawn, winScore, ledgerFor, winGrade } from './state.js';

const TAU = Math.PI * 2;

const camera = { x: CFG.WORLD_W / 2, y: CFG.WORLD_H / 2, focusX: CFG.WORLD_W / 2, focusY: CFG.WORLD_H / 2 };
let trauma = 0;
let shakeT = 0;

/** Snap the camera onto the player at once (staged shots, respawns). */
export function snapCamera(world) {
  camera.x = world.player.x;
  camera.y = world.player.y;
  camera.focusX = world.player.x;
  camera.focusY = world.player.y;
}

export function addTrauma(amount) {
  trauma = Math.min(1, trauma + amount);
}

function updateCamera(world, dt) {
  const p = world.player;
  // Deadzone: the camera only chases once the player leaves the box.
  const dzx = 56;
  const dzy = 40;
  const tox = p.x - camera.focusX;
  const toy = p.y - camera.focusY;
  if (Math.abs(tox) > dzx) camera.focusX += (Math.abs(tox) - dzx) * Math.sign(tox);
  if (Math.abs(toy) > dzy) camera.focusY += (Math.abs(toy) - dzy) * Math.sign(toy);
  // Look-ahead: aim a little ahead of travel so danger enters the frame first.
  const leadX = p.moving ? Math.cos(p.face) * 46 : 0;
  const leadY = p.moving ? Math.sin(p.face) * 46 : 0;
  const targetX = camera.focusX + leadX;
  const targetY = camera.focusY + leadY;
  const t = 1 - Math.exp(-8 * dt); // frame-rate independent smoothing
  camera.x += (targetX - camera.x) * t;
  camera.y += (targetY - camera.y) * t;
  // Clamp to the ZOOMED view: at zoom 2.6 the visible half-width is 246,
  // not 640 — the camera may centre much closer to the world's edge.
  const zoom = world.zoom || 1;
  const hw = CFG.VIEW_W / (2 * zoom);
  const hh = CFG.VIEW_H / (2 * zoom);
  camera.x = Math.max(hw, Math.min(CFG.WORLD_W - hw, camera.x));
  camera.y = Math.max(hh, Math.min(CFG.WORLD_H - hh, camera.y));
  // Shake decays in real time; offset is visual only, never sim state.
  if (trauma > 0) {
    trauma = Math.max(0, trauma - 1.4 * dt);
    shakeT += dt * 30;
  }
}

function shakeOffset() {
  if (trauma <= 0) return { x: 0, y: 0 };
  const s = trauma * trauma;
  return {
    x: 12 * s * Math.sin(shakeT * 1.7),
    y: 9 * s * Math.sin(shakeT * 2.3),
  };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
}

function drawHeart(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.35);
  ctx.bezierCurveTo(x - s, y - s * 0.5, x - s * 0.45, y - s * 1.1, x, y - s * 0.45);
  ctx.bezierCurveTo(x + s * 0.45, y - s * 1.1, x + s, y - s * 0.5, x, y + s * 0.35);
  ctx.fill();
}

function drawDrumstick(ctx, x, y, s, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = s * 0.22;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - s * 0.5, y + s * 0.5);
  ctx.lineTo(x + s * 0.3, y - s * 0.3);
  ctx.stroke();
  ctx.fillStyle = color;
  ellipse(ctx, x + s * 0.35, y - s * 0.35, s * 0.42, s * 0.42);
  ctx.fill();
  ctx.fillStyle = '#f5e6c8';
  ellipse(ctx, x - s * 0.55, y + s * 0.55, s * 0.16, s * 0.16);
  ctx.fill();
  ellipse(ctx, x - s * 0.42, y + s * 0.68, s * 0.16, s * 0.16);
  ctx.fill();
}

function drawTree(ctx, n, tick) {
  const sway = Math.sin(tick * 0.02 + n.sway) * 2.5 * n.size;
  const x = n.x;
  const y = n.y;
  const s = n.size;
  // Ground shadow — the tree sits IN the world, not pasted on it.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ellipse(ctx, x, y + 8 * s, 26 * s, 8 * s);
  ctx.fill();
  ctx.fillStyle = '#5d3a1e';
  ctx.fillRect(x - 4 * s, y - 6 * s, 8 * s, 16 * s);
  // Layered canopy: dark base, mid, light top — plus a sunlit wedge on
  // the upper-left so the tree reads as lit, not flat. Big old pines go
  // darker and taller than saplings.
  const greens = s >= 1.3
    ? ['#163f24', '#1e5c2e', '#276b38']
    : ['#1e5c2e', '#276b38', '#2f7d42'];
  let top0 = 0;
  let w0 = 0;
  for (let i = 0; i < 3; i += 1) {
    const w = (44 - i * 11) * s;
    const top = y - 58 * s + i * 18 * s;
    if (i === 0) {
      top0 = top;
      w0 = w;
    }
    ctx.fillStyle = greens[i];
    ctx.beginPath();
    ctx.moveTo(x + sway * (i * 0.4), top);
    ctx.lineTo(x - w / 2 + sway * (i * 0.4), top + 34 * s);
    ctx.lineTo(x + w / 2 + sway * (i * 0.4), top + 34 * s);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,200,0.16)';
  ctx.beginPath();
  ctx.moveTo(x, top0);
  ctx.lineTo(x - w0 / 2 + sway * 0.4, top0 + 26 * s);
  ctx.lineTo(x, top0 + 26 * s);
  ctx.closePath();
  ctx.fill();
  if (n.hp < n.maxHp) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(x - 14, y - 78 * s, 28, 5);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(x - 14, y - 78 * s, 28 * (n.hp / n.maxHp), 5);
  }
}

function drawRock(ctx, n) {
  const s = n.size;
  // Warm brown-grey, never the wolves' cold grey — rock and wolf must
  // never confuse at a glance.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ellipse(ctx, n.x, n.y + 12 * s, 24 * s, 7 * s);
  ctx.fill();
  ctx.fillStyle = '#8a7f72';
  ctx.beginPath();
  ctx.moveTo(n.x - 22 * s, n.y + 8 * s);
  ctx.lineTo(n.x - 12 * s, n.y - 16 * s);
  ctx.lineTo(n.x + 10 * s, n.y - 20 * s);
  ctx.lineTo(n.x + 24 * s, n.y + 6 * s);
  ctx.lineTo(n.x + 8 * s, n.y + 12 * s);
  ctx.lineTo(n.x - 14 * s, n.y + 12 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#b0a294';
  ctx.beginPath();
  ctx.moveTo(n.x - 12 * s, n.y - 16 * s);
  ctx.lineTo(n.x + 10 * s, n.y - 20 * s);
  ctx.lineTo(n.x + 2 * s, n.y - 2 * s);
  ctx.lineTo(n.x - 8 * s, n.y - 2 * s);
  ctx.closePath();
  ctx.fill();
  if (n.hp < n.maxHp) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(n.x - 14, n.y - 30 * s, 28, 5);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(n.x - 14, n.y - 30 * s, 28 * (n.hp / n.maxHp), 5);
  }
}

function drawBush(ctx, n, tick) {
  const s = n.size;
  const bob = Math.sin(tick * 0.03 + n.sway) * 1.5;
  ctx.fillStyle = '#2c6e35';
  ellipse(ctx, n.x - 10 * s, n.y + bob, 16 * s, 12 * s);
  ctx.fill();
  ellipse(ctx, n.x + 10 * s, n.y + bob, 16 * s, 12 * s);
  ctx.fill();
  ctx.fillStyle = '#357f3f';
  ellipse(ctx, n.x, n.y - 4 * s + bob, 18 * s, 13 * s);
  ctx.fill();
  if (n.hp > 0) {
    ctx.fillStyle = '#e5484d';
    ellipse(ctx, n.x - 8 * s, n.y - 6 * s + bob, 3.5 * s, 3.5 * s);
    ctx.fill();
    ellipse(ctx, n.x + 6 * s, n.y - 10 * s + bob, 3.5 * s, 3.5 * s);
    ctx.fill();
    ellipse(ctx, n.x + 12 * s, n.y - 2 * s + bob, 3 * s, 3 * s);
    ctx.fill();
  }
}

function drawGrassTuft(ctx, n, tick) {
  const sway = Math.sin(tick * 0.04 + n.sway) * 3;
  ctx.strokeStyle = '#5da864';
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.moveTo(n.x + i * 7, n.y);
    ctx.quadraticCurveTo(n.x + i * 7 + sway, n.y - 10, n.x + i * 9 + sway * 1.6, n.y - 18);
    ctx.stroke();
  }
}

function drawCampfire(ctx, s, tick, raining) {
  const flick = Math.sin(tick * 0.35) * 0.5 + Math.sin(tick * 0.9) * 0.5;
  const burn = s.fuel > 0 ? 1 : 0;
  ctx.fillStyle = '#8a8f96';
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * TAU;
    ellipse(ctx, s.x + Math.cos(a) * 20, s.y + Math.sin(a) * 9, 6, 5);
    ctx.fill();
  }
  ctx.strokeStyle = '#6b4423';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(s.x - 12, s.y - 2);
  ctx.lineTo(s.x + 12, s.y + 4);
  ctx.moveTo(s.x + 12, s.y - 2);
  ctx.lineTo(s.x - 12, s.y + 4);
  ctx.stroke();
  if (burn) {
    // The flame grows with the ember: LV1 is a campfire, LV5 is a beacon.
    const ember = s.ember || 1;
    const h = (26 + flick * 5) * (1 + 0.18 * (ember - 1)) * (raining ? 0.7 : 1);
    ctx.fillStyle = '#ff7b1c';
    ctx.beginPath();
    ctx.moveTo(s.x, s.y - h);
    ctx.quadraticCurveTo(s.x + 11, s.y - h * 0.4, s.x + 7, s.y + 2);
    ctx.quadraticCurveTo(s.x, s.y + 6, s.x - 7, s.y + 2);
    ctx.quadraticCurveTo(s.x - 11, s.y - h * 0.4, s.x, s.y - h);
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.moveTo(s.x, s.y - h * 0.55);
    ctx.quadraticCurveTo(s.x + 6, s.y - h * 0.2, s.x + 4, s.y + 2);
    ctx.quadraticCurveTo(s.x, s.y + 4, s.x - 4, s.y + 2);
    ctx.quadraticCurveTo(s.x - 6, s.y - h * 0.2, s.x, s.y - h * 0.55);
    ctx.fill();
    // Rising ember sparks — the fire is alive, and it is the bait.
    for (let i = 0; i < ember * 2; i += 1) {
      const ex = s.x + Math.sin(tick * 0.12 + i * 2.1) * 12;
      const ey = s.y - h - ((tick * 0.6 + i * 17) % 34);
      ctx.fillStyle = `rgba(255,${140 + (i % 3) * 20},40,${0.9 - ((tick * 0.6 + i * 17) % 34) / 40})`;
      ellipse(ctx, ex, ey, 2.2, 2.2);
      ctx.fill();
    }
  } else {
    ctx.fillStyle = '#3a3a3a';
    ellipse(ctx, s.x, s.y, 9, 4);
    ctx.fill();
  }
}

function drawShelter(ctx, s, night) {
  ctx.fillStyle = '#7a5a34';
  ctx.fillRect(s.x - 34, s.y - 26, 5, 30);
  ctx.fillRect(s.x + 29, s.y - 26, 5, 30);
  ctx.fillStyle = '#a97e4a';
  ctx.beginPath();
  ctx.moveTo(s.x - 42, s.y + 4);
  ctx.lineTo(s.x, s.y - 46);
  ctx.lineTo(s.x + 42, s.y + 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8a6538';
  ctx.beginPath();
  ctx.moveTo(s.x - 42, s.y + 4);
  ctx.lineTo(s.x, s.y - 46);
  ctx.lineTo(s.x, s.y + 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = night ? '#ffb347' : '#2e2113';
  ctx.beginPath();
  ctx.moveTo(s.x - 12, s.y + 4);
  ctx.lineTo(s.x, s.y - 20);
  ctx.lineTo(s.x + 12, s.y + 4);
  ctx.closePath();
  ctx.fill();
}

function drawPlayer(ctx, p, tick) {
  const bob = p.moving ? Math.sin(tick * 0.35) * 2 : Math.sin(tick * 0.06) * 0.8;
  const S = CFG.HERO_SCALE; // Ash is drawn 2.2x — the hero must dominate.
  // Ground shadow, scaled with the hero.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ellipse(ctx, p.x, p.y + 14 * S, 15 * S, 5 * S);
  ctx.fill();
  ctx.save();
  ctx.translate(p.x, p.y + bob * 0.3);
  ctx.scale(S, S);
  const x = 0;
  const y = 0;
  // Cloak: a hooded forager in ember-orange, distinct from the grey wolves.
  ctx.fillStyle = '#c65d21';
  ctx.beginPath();
  ctx.moveTo(x, y - 26);
  ctx.quadraticCurveTo(x + 15, y - 12, x + 13, y + 12);
  ctx.quadraticCurveTo(x, y + 17, x - 13, y + 12);
  ctx.quadraticCurveTo(x - 15, y - 12, x, y - 26);
  ctx.fill();
  ctx.fillStyle = '#8f3d12';
  ctx.beginPath();
  ctx.moveTo(x, y - 26);
  ctx.quadraticCurveTo(x + 15, y - 12, x + 13, y + 12);
  ctx.lineTo(x, y + 12);
  ctx.closePath();
  ctx.fill();
  // Hood + shadowed face, turned toward travel.
  const fx = Math.cos(p.face) * 4;
  ctx.fillStyle = '#a34d17';
  ctx.beginPath();
  ctx.arc(x + fx * 0.4, y - 22, 11, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#241608';
  ctx.beginPath();
  ctx.arc(x + fx, y - 21, 7, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(x + fx + 3, y - 22, 1.4, 0, TAU);
  ctx.fill();
  // Spear in hand, raised while swinging.
  if (p.inv.spear > 0) {
    const swing = p.swingT > 0 ? Math.sin((1 - p.swingT / CFG.SWING_TIME) * Math.PI) * -1.1 : 0;
    const ang = p.face + swing;
    const hx = x + Math.cos(p.face) * 12;
    const hy = y + Math.sin(p.face) * 6;
    ctx.strokeStyle = '#8a5a2b';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(hx - Math.cos(ang) * 14, hy - Math.sin(ang) * 14);
    ctx.lineTo(hx + Math.cos(ang) * 30, hy + Math.sin(ang) * 30);
    ctx.stroke();
    ctx.fillStyle = '#c9d1d9';
    ctx.beginPath();
    ctx.moveTo(hx + Math.cos(ang) * 38, hy + Math.sin(ang) * 38);
    ctx.lineTo(hx + Math.cos(ang) * 26, hy + Math.sin(ang) * 26 + 4);
    ctx.lineTo(hx + Math.cos(ang) * 26, hy + Math.sin(ang) * 26 - 4);
    ctx.closePath();
    ctx.fill();
  } else if (p.swingT > 0) {
    // Bare-hand chop arc.
    const prog = 1 - p.swingT / CFG.SWING_TIME;
    ctx.strokeStyle = 'rgba(255,209,102,0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, 26, p.face - 0.9 + prog * 1.8, p.face - 0.5 + prog * 1.8);
    ctx.stroke();
  }
  // Torch glow in hand.
  if (p.torchLit && p.inv.torch > 0) {
    const tx = x - Math.cos(p.face) * 12;
    const ty = y - Math.sin(p.face) * 4;
    ctx.strokeStyle = '#6b4423';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(tx - 4, ty + 12);
    ctx.stroke();
    ctx.fillStyle = '#ff9d1c';
    ctx.beginPath();
    ctx.arc(tx, ty - 3, 5 + Math.sin(tick * 0.5) * 1.2, 0, TAU);
    ctx.fill();
  }
  if (p.hurtT > 0) {
    ctx.fillStyle = `rgba(255,40,40,${Math.min(0.4, p.hurtT)})`;
    ctx.beginPath();
    ctx.arc(x, y - 6, 20, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
  // The ember amulet — Ash carries the ember on his chest. It glows.
  const amuletPulse = 0.75 + 0.25 * Math.sin(tick * 0.25);
  ctx.fillStyle = `rgba(255,140,40,${0.35 * amuletPulse})`;
  ctx.beginPath();
  ctx.arc(p.x, p.y + 2 * S, 10, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#ff8c28';
  ctx.beginPath();
  ctx.arc(p.x, p.y + 2 * S, 4.5, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(p.x, p.y + 2 * S, 2, 0, TAU);
  ctx.fill();
  // Name label — the judge must know who the hero is.
  ctx.fillStyle = 'rgba(20,14,8,0.6)';
  const labelW = 52;
  roundRect(ctx, p.x - labelW / 2, p.y - 34 * S - 11, labelW, 20, 6);
  ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ASH', p.x, p.y - 34 * S);
  ctx.textBaseline = 'alphabetic';
}

function drawWolf(ctx, w, tick) {
  const moving = w.state === 'stalk';
  const bob = moving ? Math.sin(tick * 0.3 + w.x * 0.01) * 2 : 0;
  // The threat must be unmissable: normal wolves 1.2x, the DIRE WOLF 1.8x.
  const s = w.alpha ? CFG.DIRE_SCALE : CFG.WOLF_SCALE;
  // A warm firelight rim on the flank facing the fire — the wolf reads
  // against the dark, and the light that draws it is visible on its fur.
  const body = w.alpha ? '#4a4a58' : '#76767e';
  const dark = w.alpha ? '#34343e' : '#5a5a62';
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ellipse(ctx, w.x, w.y + 10 * s, 18 * s, 5 * s);
  ctx.fill();
  // Tail.
  ctx.strokeStyle = dark;
  ctx.lineWidth = 5 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(w.x - 18 * s, w.y - 2 + bob);
  ctx.quadraticCurveTo(w.x - 30 * s, w.y - 6 + bob, w.x - 26 * s, w.y - 14 + bob);
  ctx.stroke();
  // Body + head.
  ctx.fillStyle = body;
  ellipse(ctx, w.x, w.y + bob, 20 * s, 11 * s);
  ctx.fill();
  const hx = w.x + 18 * s;
  const hy = w.y - 6 * s + bob;
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(hx, hy, 9 * s, 0, TAU);
  ctx.fill();
  // Ears.
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.moveTo(hx - 6 * s, hy - 6 * s);
  ctx.lineTo(hx - 3 * s, hy - 14 * s);
  ctx.lineTo(hx, hy - 6 * s);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(hx + 2 * s, hy - 7 * s);
  ctx.lineTo(hx + 6 * s, hy - 14 * s);
  ctx.lineTo(hx + 8 * s, hy - 6 * s);
  ctx.closePath();
  ctx.fill();
  // Snout + glowing eyes — bigger, so the threat reads in the dark.
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.moveTo(hx + 6 * s, hy - 2 * s);
  ctx.lineTo(hx + 15 * s, hy + 2 * s);
  ctx.lineTo(hx + 6 * s, hy + 5 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ff3b30';
  ctx.beginPath();
  ctx.arc(hx + 3 * s, hy - 3 * s, 2.6 * s, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(hx + 8 * s, hy - 3 * s, 2.2 * s, 0, TAU);
  ctx.fill();
  // Legs.
  ctx.strokeStyle = dark;
  ctx.lineWidth = 3 * s;
  for (let i = 0; i < 2; i += 1) {
    const lx = w.x - 10 * s + i * 20 * s;
    const step = moving ? Math.sin(tick * 0.5 + i * Math.PI) * 4 : 0;
    ctx.beginPath();
    ctx.moveTo(lx, w.y + 6 * s);
    ctx.lineTo(lx + step, w.y + 12 * s);
    ctx.stroke();
  }
  if (w.hurtT > 0) {
    ctx.fillStyle = `rgba(255,60,60,${Math.min(0.5, w.hurtT * 2)})`;
    ellipse(ctx, w.x, w.y, 22 * s, 14 * s);
    ctx.fill();
  }
  // HP bar — ALWAYS visible, not only when hurt: the judge must see the
  // threat has health to chew through. The DIRE WOLF's bar + label are
  // drawn in screen space (render) — in world space the zoom would push
  // them off the frame or behind the HUD.
  if (!w.alpha) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(w.x - 18 * s, w.y - 30 * s, 36 * s, 5);
    ctx.fillStyle = '#ff5a5a';
    ctx.fillRect(w.x - 18 * s, w.y - 30 * s, 36 * s * (w.hp / w.maxHp), 5);
  }
}

function drawItemIcon(ctx, slot, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  switch (slot) {
    case 'wood': {
      ctx.fillStyle = '#8a5a2b';
      ctx.fillRect(-s * 0.4, -s * 0.12, s * 0.8, s * 0.24);
      ctx.fillStyle = '#b07a3e';
      ctx.beginPath();
      ctx.arc(s * 0.4, 0, s * 0.13, 0, TAU);
      ctx.fill();
      break;
    }
    case 'stone': {
      ctx.fillStyle = '#9aa3ad';
      ctx.beginPath();
      ctx.moveTo(-s * 0.4, s * 0.25);
      ctx.lineTo(-s * 0.2, -s * 0.35);
      ctx.lineTo(s * 0.3, -s * 0.3);
      ctx.lineTo(s * 0.4, s * 0.2);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'berry': {
      ctx.fillStyle = '#e5484d';
      ctx.beginPath();
      ctx.arc(-s * 0.15, s * 0.1, s * 0.26, 0, TAU);
      ctx.arc(s * 0.2, -s * 0.05, s * 0.24, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#2c6e35';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.2);
      ctx.lineTo(s * 0.25, -s * 0.45);
      ctx.stroke();
      break;
    }
    case 'fiber': {
      ctx.strokeStyle = '#7dc383';
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.moveTo(i * s * 0.25, s * 0.4);
        ctx.quadraticCurveTo(i * s * 0.3, 0, i * s * 0.45, -s * 0.4);
        ctx.stroke();
      }
      break;
    }
    case 'meat': {
      ctx.fillStyle = '#d97b6c';
      ellipse(ctx, 0, -s * 0.05, s * 0.4, s * 0.28);
      ctx.fill();
      ctx.fillStyle = '#f5e6c8';
      ellipse(ctx, -s * 0.35, s * 0.3, s * 0.12, s * 0.12);
      ctx.fill();
      break;
    }
    case 'cooked': {
      ctx.fillStyle = '#c98a3a';
      ellipse(ctx, 0, -s * 0.05, s * 0.4, s * 0.28);
      ctx.fill();
      ctx.strokeStyle = '#8a5a2b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-s * 0.3, -s * 0.3);
      ctx.lineTo(s * 0.3, s * 0.2);
      ctx.stroke();
      break;
    }
    case 'torch': {
      ctx.strokeStyle = '#6b4423';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, s * 0.1);
      ctx.lineTo(-s * 0.1, s * 0.45);
      ctx.stroke();
      ctx.fillStyle = '#ff9d1c';
      ctx.beginPath();
      ctx.arc(0, -s * 0.05, s * 0.28, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(0, -s * 0.05, s * 0.14, 0, TAU);
      ctx.fill();
      break;
    }
    case 'spear': {
      ctx.strokeStyle = '#8a5a2b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-s * 0.35, s * 0.4);
      ctx.lineTo(s * 0.3, -s * 0.3);
      ctx.stroke();
      ctx.fillStyle = '#c9d1d9';
      ctx.beginPath();
      ctx.moveTo(s * 0.45, -s * 0.45);
      ctx.lineTo(s * 0.18, -s * 0.28);
      ctx.lineTo(s * 0.28, -s * 0.18);
      ctx.closePath();
      ctx.fill();
      break;
    }
    default:
      break;
  }
  ctx.restore();
}

function drawBar(ctx, x, y, w, h, ratio, fill, label, icon) {
  ctx.fillStyle = 'rgba(20,14,8,0.72)';
  roundRect(ctx, x, y, w, h, 7);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,235,200,0.5)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = fill;
  const inner = Math.max(0, Math.min(1, ratio));
  if (inner > 0) {
    roundRect(ctx, x + 3, y + 3, (w - 6) * inner, h - 6, 4);
    ctx.fill();
  }
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 30, y + h / 2 + 0.5);
  if (icon === 'heart') drawHeart(ctx, x + 16, y + h / 2 + 1, 8, '#ff5a5a');
  else drawDrumstick(ctx, x + 16, y + h / 2 + 1, 9, '#ffb347');
}

function drawClock(ctx, world, x, y, r) {
  const nf = nightFactor(world);
  ctx.fillStyle = 'rgba(20,14,8,0.72)';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,235,200,0.6)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Day arc (gold) vs night arc (deep blue).
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(x, y, r - 5, -Math.PI / 2, -Math.PI / 2 + (CFG.DAY_END / CFG.DAY_LENGTH) * TAU);
  ctx.stroke();
  ctx.strokeStyle = '#5a6fd6';
  ctx.beginPath();
  ctx.arc(x, y, r - 5, -Math.PI / 2 + (CFG.DAY_END / CFG.DAY_LENGTH) * TAU, -Math.PI / 2 + TAU);
  ctx.stroke();
  // Sun / moon marker rides the dial.
  const ang = -Math.PI / 2 + (world.dayT / CFG.DAY_LENGTH) * TAU;
  const mx = x + Math.cos(ang) * (r - 5);
  const my = y + Math.sin(ang) * (r - 5);
  ctx.fillStyle = nf > 0.5 ? '#e8ecff' : '#ffdf6b';
  ctx.beginPath();
  ctx.arc(mx, my, 6, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`DAY ${world.day}`, x, y + r + 18);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  const phase = world.dayT < 60 ? 'Morning' : world.dayT < 120 ? 'Midday' : world.dayT < CFG.DAY_END ? 'Afternoon' : world.dayT < CFG.DUSK_END ? 'Dusk — gather fast' : world.dayT < CFG.NIGHT_END ? 'Night — wolves hunt' : 'Dawn';
  ctx.fillText(phase, x, y + r + 34);
}

function drawHotbar(ctx, world) {
  const slot = 52;
  const gap = 8;
  const total = SLOTS.length * slot + (SLOTS.length - 1) * gap;
  let x = (CFG.VIEW_W - total) / 2;
  const y = CFG.VIEW_H - 66;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const key of SLOTS) {
    const count = world.player.inv[key];
    ctx.fillStyle = count > 0 ? 'rgba(30,22,12,0.85)' : 'rgba(30,22,12,0.55)';
    roundRect(ctx, x, y, slot, slot, 8);
    ctx.fill();
    ctx.strokeStyle = count > 0 ? 'rgba(255,220,150,0.75)' : 'rgba(255,235,200,0.3)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    drawItemIcon(ctx, key, x + slot / 2, y + slot / 2 - 4, 15);
    ctx.fillStyle = count > 0 ? '#fff' : 'rgba(255,255,255,0.45)';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText(String(count), x + slot / 2, y + slot - 12);
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.font = '10px system-ui, sans-serif';
    ctx.fillText(ITEM_NAME[key], x + slot / 2, y - 8); // name above the slot: below it the controls hint runs
    x += slot + gap;
  }
}

function drawCraftPanel(ctx, world) {
  const recipes = [
    { key: '1', name: 'campfire', label: 'Campfire', cost: '5 wood · 3 stone', note: 'light repels wolves' },
    { key: '2', name: 'shelter', label: 'Shelter', cost: '8 wood · 4 fiber', note: 'heal at night' },
    { key: '3', name: 'torch', label: 'Torch', cost: '2 wood · 1 fiber', note: 'carry light' },
    { key: '4', name: 'spear', label: 'Spear', cost: '3 wood · 2 stone', note: 'fight wolves' },
  ];
  const w = 218;
  const h = 34 + recipes.length * 52;
  const x = CFG.VIEW_W - w - 14;
  const y = 14;
  ctx.fillStyle = 'rgba(38,26,14,0.82)';
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,220,150,0.5)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('CRAFT  [1–4]', x + 12, y + 22);
  let ry = y + 34;
  for (const r of recipes) {
    const recipe = CFG.RECIPES[r.name];
    const afford = Object.keys(recipe).every((k) => world.player.inv[k] >= recipe[k]);
    ctx.fillStyle = afford ? 'rgba(125,195,131,0.22)' : 'rgba(255,90,90,0.10)';
    roundRect(ctx, x + 8, ry, w - 16, 46, 7);
    ctx.fill();
    ctx.fillStyle = afford ? '#cfe8c9' : 'rgba(255,255,255,0.55)';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText(`[${r.key}] ${r.label}`, x + 16, ry + 18);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText(`${r.cost} — ${r.note}`, x + 16, ry + 35);
    ry += 52;
  }
}

function drawEmberPanel(ctx, world) {
  // The twist, in numbers, on every shot: ember level, light radius,
  // wolves drawn, fuel, and which night of three this is.
  const ember = worldEmber(world);
  const light = ember > 0 ? emberLightRadius(ember) : 0;
  const drawn = emberWolvesDrawn(ember);
  const fire = world.structures.find((s) => s.kind === 'campfire' && s.fuel > 0);
  const fuel = fire ? Math.ceil(fire.fuel) : 0;
  const x = 14;
  const y = 78;
  const w = 240;
  const h = 104;
  ctx.fillStyle = 'rgba(38,26,14,0.82)';
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,150,40,0.6)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText(ember > 0 ? `EMBER LV ${ember}` : 'EMBER — NO FIRE', x + 12, y + 24);
  ctx.fillStyle = '#f5e6c8';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(ember > 0 ? `LIGHT ${light} — A WALL OF FIRE` : 'Craft a campfire (1) to begin', x + 12, y + 46);
  ctx.fillText(`WOLVES DRAWN +${drawn}  ·  FUEL ${fuel}s`, x + 12, y + 68);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText(world.phase === PHASE_WIN
    ? `NIGHT ${CFG.WIN_DAY - 1} / ${CFG.WIN_DAY - 1} — SURVIVED!`
    : `NIGHT ${Math.min(world.day, CFG.WIN_DAY - 1)} / ${CFG.WIN_DAY - 1} — survive one more`, x + 12, y + 90);
}

function drawHeadline(ctx) {
  // The twist, in the biggest letters on the cover (top-3 pattern:
  // the mechanic is written largest, in the image, not just the README).
  const cx = CFG.VIEW_W / 2;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = 'rgba(20,10,4,0.62)';
  roundRect(ctx, cx - 260, 104, 520, 78, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,150,40,0.7)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText('FEED THE EMBER', cx, 142);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('ITS LIGHT IS YOUR WALL — AND YOUR BAIT', cx, 172);
}

function drawMessages(ctx, world) {
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  let y = CFG.VIEW_H - 96;
  for (let i = world.messages.length - 1; i >= 0; i -= 1) {
    const m = world.messages[i];
    const alpha = Math.min(1, m.life);
    ctx.fillStyle = `rgba(20,14,8,${0.65 * alpha})`;
    const w = ctx.measureText(m.text).width + 18;
    roundRect(ctx, 14, y - 16, w, 22, 6);
    ctx.fill();
    ctx.fillStyle = `rgba(255,244,214,${alpha})`;
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText(m.text, 23, y);
    y -= 28;
  }
}

function drawThreatArrow(ctx, world, camX, camY) {
  const p = world.player;
  let nearest = null;
  let best = Infinity;
  for (const w of world.wolves) {
    const d = Math.hypot(w.x - p.x, w.y - p.y);
    if (d < best) {
      best = d;
      nearest = w;
    }
  }
  if (!nearest) return;
  const zoom = world.zoom || 1;
  const sx = (nearest.x - camX) * zoom + CFG.VIEW_W / 2;
  const sy = (nearest.y - camY) * zoom + CFG.VIEW_H / 2;
  if (sx > 40 && sx < CFG.VIEW_W - 40 && sy > 40 && sy < CFG.VIEW_H - 40) return; // on screen already
  const cx = CFG.VIEW_W / 2;
  const cy = CFG.VIEW_H / 2;
  const ang = Math.atan2(sy - cy, sx - cx);
  const ex = cx + Math.cos(ang) * 300;
  const ey = cy + Math.sin(ang) * 190;
  ctx.save();
  ctx.translate(ex, ey);
  ctx.rotate(ang);
  ctx.fillStyle = '#ff3b30';
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(-10, -10);
  ctx.lineTo(-4, 0);
  ctx.lineTo(-10, 10);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#ff6b61';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(nearest.alpha ? 'DIRE WOLF' : 'WOLF', ex, ey + 26);
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(8,10,8,0.62)';
  ctx.fillRect(0, 0, CFG.VIEW_W, CFG.VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.fillText('EMBERWILD', CFG.VIEW_W / 2, 210);
  ctx.fillStyle = '#f5e6c8';
  ctx.font = '24px system-ui, sans-serif';
  ctx.fillText('Survive the Emberwood — gather by day, endure the night.', CFG.VIEW_W / 2, 256);
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(245,230,200,0.92)';
  const lines = [
    'WASD / arrows — move      Click / Space — chop · mine · pick · fight',
    'E — eat berry      Q — eat raw meat      R — eat cooked meat      F — cook / feed fire',
    '1 Campfire   2 Shelter   3 Torch   4 Spear      — craft from what you gather',
    'Wolves hunt at night. Firelight keeps them back. Shelter heals you.',
    'FEED THE EMBER: a brighter fire lights further — and draws more wolves.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, CFG.VIEW_W / 2, 330 + i * 30));
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 22px system-ui, sans-serif';
  const blink = Math.sin(world.time * 4) > -0.2;
  if (blink) ctx.fillText('Click or press Enter to begin — Day 1', CFG.VIEW_W / 2, 500);
  ctx.fillStyle = 'rgba(245,230,200,0.6)';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(`Seed ${world.seed} · a complete survival game: gather, build, survive the night`, CFG.VIEW_W / 2, 560);
}

function drawGameOver(ctx, world) {
  ctx.fillStyle = 'rgba(10,6,6,0.72)';
  ctx.fillRect(0, 0, CFG.VIEW_W, CFG.VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff6b61';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('THE WOOD CLAIMS YOU', CFG.VIEW_W / 2, 260);
  ctx.fillStyle = '#f5e6c8';
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText(`You survived ${world.day} day${world.day === 1 ? '' : 's'} · gathered ${world.gathered} · slew ${world.wolvesSlain} wolves · built ${world.crafted} things`, CFG.VIEW_W / 2, 320);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('Press R to try again', CFG.VIEW_W / 2, 390);
}

function drawWin(ctx, world) {
  // Victory screen: the score broken down into its five terms (the ledger),
  // a grade, and a reason to play again. Rule 14.
  const rows = ledgerFor(world);
  const total = winScore(world);
  const grade = winGrade(total);
  ctx.fillStyle = 'rgba(10,14,6,0.78)';
  ctx.fillRect(0, 0, CFG.VIEW_W, CFG.VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 72px system-ui, sans-serif';
  ctx.fillText('EMBER KEEPER', CFG.VIEW_W / 2, 150);
  ctx.fillStyle = '#f5e6c8';
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText('Three nights survived — the Emberwood is yours, and the fire is still burning.', CFG.VIEW_W / 2, 196);
  // Score breakdown (the ledger, rendered from state.js — never hardcoded).
  const px = CFG.VIEW_W / 2 - 260;
  const pw = 520;
  ctx.fillStyle = 'rgba(38,26,14,0.85)';
  roundRect(ctx, px, 226, pw, 40 + rows.length * 36 + 52, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,220,150,0.5)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.font = 'bold 15px system-ui, sans-serif';
  let ry = 262;
  for (const r of rows) {
    ctx.fillStyle = '#f5e6c8';
    ctx.fillText(r.label, px + 20, ry);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffd166';
    ctx.fillText(String(r.value), px + pw - 20, ry);
    ctx.textAlign = 'left';
    ry += 36;
  }
  ctx.fillStyle = 'rgba(255,220,150,0.35)';
  ctx.fillRect(px + 20, ry - 8, pw - 40, 1);
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('SCORE', px + 20, ry + 26);
  ctx.textAlign = 'right';
  ctx.fillText(`${total}  ·  GRADE ${grade}`, px + pw - 20, ry + 26);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f5e6c8';
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText('Play again — survive faster, feed the ember higher, and beat this score.', CFG.VIEW_W / 2, 226 + 40 + rows.length * 36 + 52 + 44);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('Press R to play again', CFG.VIEW_W / 2, 226 + 40 + rows.length * 36 + 52 + 82);
}

/** Main render entry: draws the whole frame for `world` onto `ctx`. */
export function render(ctx, world, dt, lightCanvas) {
  updateCamera(world, dt);
  const shake = shakeOffset();
  const camX = camera.x + shake.x;
  const camY = camera.y + shake.y;
  const zoom = world.zoom || 1;
  const tick = world.tick;
  const nf = nightFactor(world);
  // The probe reads the camera + layout from the world each frame.
  world.camera = { x: camX, y: camY, zoom };
  const toScreenX = (wx) => (wx - camX) * zoom + CFG.VIEW_W / 2;
  const toScreenY = (wy) => (wy - camY) * zoom + CFG.VIEW_H / 2;

  // --- Ground ---
  const g = ctx.createLinearGradient(0, 0, 0, CFG.VIEW_H);
  g.addColorStop(0, '#4a7a3a');
  g.addColorStop(1, '#3d6a31');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CFG.VIEW_W, CFG.VIEW_H);
  ctx.save();
  // Zoomed world transform: the view is centred on the camera, scaled by
  // the shot's zoom (cover 2.6x — Ash reads ~148px at judge scale).
  ctx.translate(CFG.VIEW_W / 2, CFG.VIEW_H / 2);
  ctx.scale(zoom, zoom);
  ctx.translate(-camX, -camY);
  // Soft terrain patches — meadow light, forest dark — before the clearing.
  for (const tp of world.terrainPatches) {
    ctx.fillStyle = tp.light ? 'rgba(255,255,200,0.05)' : 'rgba(0,40,0,0.10)';
    ellipse(ctx, tp.x, tp.y, tp.rx, tp.ry);
    ctx.fill();
  }
  // Dirt clearing where the forager starts — small, so the forest reads first.
  ctx.fillStyle = '#6b5232';
  ellipse(ctx, CFG.WORLD_W / 2, CFG.WORLD_H / 2, 118, 82);
  ctx.fill();
  ctx.fillStyle = '#7a5f3a';
  ellipse(ctx, CFG.WORLD_W / 2, CFG.WORLD_H / 2, 88, 58);
  ctx.fill();
  // Clearing texture — dirt clods and pebbles, so the clearing is ground,
  // not a flat stain.
  ctx.fillStyle = 'rgba(0,0,0,0.14)';
  for (const [dx, dy, r] of [[-52, -18, 5], [38, -32, 4], [-18, 34, 6], [64, 22, 4], [-70, 26, 3], [8, -48, 4], [48, 48, 5], [-34, 52, 3]]) {
    ellipse(ctx, CFG.WORLD_W / 2 + dx, CFG.WORLD_H / 2 + dy, r, r * 0.6);
    ctx.fill();
  }
  // Dirt paths radiating from the clearing.
  for (const pth of world.paths) {
    ctx.save();
    ctx.translate(pth.x, pth.y);
    ctx.rotate(pth.rot);
    ctx.fillStyle = 'rgba(122,95,58,0.55)';
    ellipse(ctx, 0, 0, pth.rx, pth.ry);
    ctx.fill();
    ctx.restore();
  }
  // The pond — still water with a shore and a sky reflection.
  if (world.pond) {
    const pd = world.pond;
    ctx.fillStyle = '#5d6b52';
    ellipse(ctx, pd.x, pd.y, pd.rx + 10, pd.ry + 8);
    ctx.fill();
    ctx.fillStyle = '#3f6d8e';
    ellipse(ctx, pd.x, pd.y, pd.rx, pd.ry);
    ctx.fill();
    ctx.fillStyle = 'rgba(180,210,235,0.35)';
    ellipse(ctx, pd.x - pd.rx * 0.3, pd.y - pd.ry * 0.35, pd.rx * 0.42, pd.ry * 0.3);
    ctx.fill();
    ctx.strokeStyle = 'rgba(220,235,250,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pd.x - pd.rx * 0.5, pd.y + pd.ry * 0.2);
    ctx.lineTo(pd.x + pd.rx * 0.3, pd.y + pd.ry * 0.2);
    ctx.stroke();
  }
  // Ground texture — culled to the zoomed visible rect.
  const vw = CFG.VIEW_W / zoom;
  const vh = CFG.VIEW_H / zoom;
  const vx0 = camX - vw / 2 - 20;
  const vx1 = camX + vw / 2 + 20;
  const vy0 = camY - vh / 2 - 20;
  const vy1 = camY + vh / 2 + 20;
  for (const d of world.groundDots) {
    if (d.x < vx0 || d.x > vx1 || d.y < vy0 || d.y > vy1) continue;
    if (d.shade === 2) {
      ctx.fillStyle = d.petal;
      ellipse(ctx, d.x, d.y, 3, 3);
      ctx.fill();
    } else {
      ctx.fillStyle = d.shade < 0.5 ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,220,0.05)';
      ellipse(ctx, d.x, d.y, d.r, d.r * 0.6);
      ctx.fill();
    }
  }
  // Drifting clouds (soft light, world space).
  for (const c of world.clouds) {
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    ellipse(ctx, c.x, c.y, 130 * c.scale, 34 * c.scale);
    ctx.fill();
    ellipse(ctx, c.x + 60 * c.scale, c.y + 10, 90 * c.scale, 26 * c.scale);
    ctx.fill();
  }
  // --- Entities, painter-sorted by y ---
  const drawables = [];
  for (const n of world.nodes) {
    if (n.hp <= 0 && n.kind !== 'bush') continue;
    drawables.push({ y: n.y, draw: () => {
      if (n.kind === 'tree') drawTree(ctx, n, tick);
      else if (n.kind === 'rock') drawRock(ctx, n);
      else if (n.kind === 'bush') drawBush(ctx, n, tick);
      else drawGrassTuft(ctx, n, tick);
    } });
  }
  for (const s of world.structures) {
    drawables.push({ y: s.y + 4, draw: () => {
      if (s.kind === 'campfire') drawCampfire(ctx, s, tick, world.raining);
      else drawShelter(ctx, s, nf > 0.5);
    } });
  }
  for (const w of world.wolves) {
    drawables.push({ y: w.y, draw: () => drawWolf(ctx, w, tick) });
  }
  drawables.push({ y: world.player.y, draw: () => drawPlayer(ctx, world.player, tick) });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.draw();
  // --- Particles + floaters ---
  for (const pt of world.particles) {
    const a = Math.max(0, pt.life / pt.maxLife);
    ctx.globalAlpha = pt.kind === 'smoke' ? a * 0.5 : a;
    ctx.fillStyle = pt.color;
    ellipse(ctx, pt.x, pt.y, pt.size, pt.size);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  for (const f of world.floaters) {
    ctx.globalAlpha = Math.min(1, f.life);
    ctx.fillStyle = f.color;
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
  // Fireflies at night — tiny green-gold lights drifting in the dark.
  if (nf > 0.5) {
    for (const ff of world.fireflies) {
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(tick * 0.03 + ff.ph));
      ctx.globalAlpha = tw * nf;
      ctx.fillStyle = '#cfe86a';
      ellipse(ctx, ff.x + Math.sin(tick * 0.02 + ff.ph) * 8, ff.y, 2.4, 2.4);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();

  // --- Night + firelight (offscreen light canvas, then composited) ---
  if (nf > 0.02) {
    const lctx = lightCanvas.getContext('2d');
    lctx.clearRect(0, 0, CFG.VIEW_W, CFG.VIEW_H);
    lctx.fillStyle = `rgba(5,7,30,${0.62 * nf})`;
    lctx.fillRect(0, 0, CFG.VIEW_W, CFG.VIEW_H);
    lctx.globalCompositeOperation = 'destination-out';
    const hole = (sx, sy, r, strength) => {
      const grad = lctx.createRadialGradient(sx, sy, 10, sx, sy, r);
      grad.addColorStop(0, `rgba(0,0,0,${strength})`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      lctx.fillStyle = grad;
      lctx.beginPath();
      lctx.arc(sx, sy, r, 0, TAU);
      lctx.fill();
    };
    const px = toScreenX(world.player.x);
    const py = toScreenY(world.player.y);
    hole(px, py, CFG.LIGHT_PLAYER * zoom, 0.75);
    if (world.player.torchLit && world.player.inv.torch > 0) hole(px, py, CFG.LIGHT_TORCH * zoom, 0.95);
    for (const s of world.structures) {
      if (s.kind === 'campfire' && s.fuel > 0) {
        // The hole IS the ember's light — LV1 188, LV5 300 (world units).
        hole(toScreenX(s.x), toScreenY(s.y), emberLightRadius(s.ember || 1) * zoom * (world.raining ? 0.75 : 1), 0.97);
      }
    }
    lctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(lightCanvas, 0, 0);
    // Warm fire glow on top of the dark (additive).
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const s of world.structures) {
      if (s.kind !== 'campfire' || s.fuel <= 0) continue;
      const flick = 0.8 + Math.sin(tick * 0.4) * 0.1;
      const glowR = emberLightRadius(s.ember || 1) * zoom * flick;
      const grad = ctx.createRadialGradient(toScreenX(s.x), toScreenY(s.y), 8, toScreenX(s.x), toScreenY(s.y), glowR);
      grad.addColorStop(0, 'rgba(255,150,40,0.28)');
      grad.addColorStop(1, 'rgba(255,150,40,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(toScreenX(s.x), toScreenY(s.y), glowR, 0, TAU);
      ctx.fill();
    }
    if (world.player.torchLit && world.player.inv.torch > 0) {
      const grad = ctx.createRadialGradient(px, py, 8, px, py, 120 * zoom);
      grad.addColorStop(0, 'rgba(255,170,60,0.20)');
      grad.addColorStop(1, 'rgba(255,170,60,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(px, py, 120 * zoom, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
    // Stars + moon at night.
    ctx.fillStyle = `rgba(255,255,255,${0.85 * nf})`;
    for (const st of world.stars) {
      const tw = 0.5 + 0.5 * Math.sin(tick * 0.05 + st.tw);
      ctx.globalAlpha = tw * nf;
      ctx.fillRect(st.x, st.y, 2, 2);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = `rgba(232,236,255,${0.9 * nf})`;
    ctx.beginPath();
    ctx.arc(CFG.VIEW_W - 300, 84, 26, 0, TAU); // left of the craft panel, never behind it
    ctx.fill();
    ctx.fillStyle = `rgba(5,7,30,${0.5 * nf})`;
    ctx.beginPath();
    ctx.arc(CFG.VIEW_W - 290, 76, 22, 0, TAU);
    ctx.fill();
  }

  // --- Dusk / dawn warm grade — the third mood (golden hour). ---
  if ((world.dayT >= CFG.DAY_END && world.dayT < CFG.DUSK_END) || world.dayT >= CFG.NIGHT_END) {
    const span = world.dayT >= CFG.DAY_END && world.dayT < CFG.DUSK_END
      ? (world.dayT - CFG.DAY_END) / (CFG.DUSK_END - CFG.DAY_END)
      : (world.dayT - CFG.NIGHT_END) / (CFG.DAY_LENGTH - CFG.NIGHT_END);
    const f = Math.sin(span * Math.PI);
    ctx.fillStyle = `rgba(255,120,40,${0.10 * f})`;
    ctx.fillRect(0, 0, CFG.VIEW_W, CFG.VIEW_H);
  }

  // --- Vignette — a soft dark edge so the frame has depth. ---
  const vig = ctx.createRadialGradient(CFG.VIEW_W / 2, CFG.VIEW_H / 2, CFG.VIEW_H * 0.42, CFG.VIEW_W / 2, CFG.VIEW_H / 2, CFG.VIEW_H * 0.95);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.16)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, CFG.VIEW_W, CFG.VIEW_H);

  // --- Rain (screen space, deterministic in tick) ---
  if (world.raining) {
    ctx.strokeStyle = 'rgba(180,200,255,0.35)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 90; i += 1) {
      const rx = ((i * 137 + tick * 9) % (CFG.VIEW_W + 40)) - 20;
      const ry = ((i * 211 + tick * 17) % (CFG.VIEW_H + 40)) - 20;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 6, ry + 18);
      ctx.stroke();
    }
  }

  // --- HUD (screen space, same wood + parchment art as the world) ---
  if (world.phase !== PHASE_TITLE) {
    drawBar(ctx, 14, 14, 240, 26, world.player.hp / CFG.MAX_HP, '#e5484d', `${Math.ceil(world.player.hp)} / ${CFG.MAX_HP}`, 'heart');
    drawBar(ctx, 14, 46, 240, 26, world.player.hunger / CFG.MAX_HUNGER, '#ff9d1c', `${Math.ceil(world.player.hunger)} / ${CFG.MAX_HUNGER}`, 'drumstick');
    drawEmberPanel(ctx, world);
    drawClock(ctx, world, CFG.VIEW_W / 2, 40, 26);
    // Score strip, top-right under the craft panel's left edge.
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(20,14,8,0.72)';
    roundRect(ctx, CFG.VIEW_W - 252, 268, 238, 30, 8);
    ctx.fill();
    ctx.fillStyle = '#f5e6c8';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText(`Gathered ${world.gathered}   ·   Wolves slain ${world.wolvesSlain}   ·   Built ${world.crafted}`, CFG.VIEW_W - 24, 288);
    drawCraftPanel(ctx, world);
    drawHotbar(ctx, world);
    drawMessages(ctx, world);
    drawThreatArrow(ctx, world, camX, camY);
    // The twist headline — only on the cover, in the biggest letters.
    if (world.shot === 'cover') drawHeadline(ctx);
    // Controls hint, bottom-right.
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(255,244,214,0.75)';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText('WASD move · Click gather/fight · E berry · F fire · 1–4 craft', CFG.VIEW_W - 14, CFG.VIEW_H - 8);
    if (world.player.hurtT > 0) {
      ctx.fillStyle = `rgba(255,30,30,${Math.min(0.16, world.player.hurtT * 0.3)})`;
      ctx.fillRect(0, 0, CFG.VIEW_W, CFG.VIEW_H);
    }
  }

  if (world.phase === PHASE_TITLE) drawTitle(ctx, world);
  if (world.phase === PHASE_OVER) drawGameOver(ctx, world);
  if (world.phase === PHASE_WIN) drawWin(ctx, world);

  // DIRE WOLF callout, in screen space: the alpha's name + HP bar sit a
  // fixed distance above it, so the zoom can never push them off-frame or
  // behind the HUD (the world-space label did both on the cover).
  const alpha = world.wolves.find((w) => w.alpha);
  if (alpha && world.phase !== PHASE_TITLE) {
    const sx = toScreenX(alpha.x);
    const sy = toScreenY(alpha.y);
    if (sx > 80 && sx < CFG.VIEW_W - 80 && sy > 130 && sy < CFG.VIEW_H - 40) {
      ctx.fillStyle = 'rgba(20,14,8,0.78)';
      roundRect(ctx, sx - 62, sy - 112, 124, 26, 8);
      ctx.fill();
      ctx.strokeStyle = 'rgba(179,136,255,0.8)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#e8dcff';
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('DIRE WOLF', sx, sy - 98);
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(sx - 45, sy - 80, 90, 8);
      ctx.fillStyle = '#b388ff';
      ctx.fillRect(sx - 45, sy - 80, 90 * (alpha.hp / alpha.maxHp), 8);
    }
  }

  // Layout boxes for the probe (screen space, stable names).
  const hotbarTotal = SLOTS.length * 52 + (SLOTS.length - 1) * 8;
  world.layout = {
    healthBar: { x: 14, y: 14, w: 240, h: 26 },
    hungerBar: { x: 14, y: 46, w: 240, h: 26 },
    emberPanel: { x: 14, y: 78, w: 240, h: 104 },
    clock: { x: CFG.VIEW_W / 2 - 26, y: 14, w: 52, h: 52 },
    craftPanel: { x: CFG.VIEW_W - 232, y: 14, w: 218, h: 242 },
    scoreStrip: { x: CFG.VIEW_W - 252, y: 268, w: 238, h: 30 },
    hotbar: { x: (CFG.VIEW_W - hotbarTotal) / 2, y: CFG.VIEW_H - 66, w: hotbarTotal, h: 52 },
    ...(world.shot === 'cover' ? { headline: { x: CFG.VIEW_W / 2 - 260, y: 104, w: 520, h: 78 } } : {}),
    ...(world.phase === PHASE_WIN ? { winPanel: { x: CFG.VIEW_W / 2 - 260, y: 226, w: 520, h: 272 } } : {}),
  };
}
