// EMBERWILD — Survive the Emberwood. Entry point: fixed-timestep loop,
// URL params, and the hooks a recorder drives (?shot=, ?autopilot=1).
//   ?seed=1337      world seed (default 1337)
//   ?shot=cover     staged screenshot scene: cover | night | build | gather
//   ?autopilot=1    the bot plays (demo / recording)
//   ?manual=1       no rAF loop — a recorder drives window.__stepOnce()
//   ?duration=30    stop after N seconds and set window.__captureDone
import { CFG } from './config.js';
import { createWorld, stepWorld, craft, eatBerry, eatMeat, useCampfire, PHASE_PLAY, PHASE_OVER, PHASE_WIN, PHASE_TITLE } from './world.js';
import { createInput, blankInput } from './input.js';
import { render, addTrauma, snapCamera } from './render.js';
import { buildProbe } from './probe.js';
import { assetsReady } from './assets.js';
import { playSound, unlockAudio, toggleMute } from './audio.js';
import { stageShot, autopilotInput } from './shots.js';

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') ?? 1337) || 1337;
const shotName = params.get('shot');
const autopilot = params.get('autopilot') === '1';
const manual = params.get('manual') === '1';
const duration = Number(params.get('duration') ?? 0) || 0;

const canvas = document.getElementById('game');
canvas.width = CFG.VIEW_W;
canvas.height = CFG.VIEW_H;
const ctx = canvas.getContext('2d');
const lightCanvas = document.createElement('canvas');
lightCanvas.width = CFG.VIEW_W;
lightCanvas.height = CFG.VIEW_H;

const world = createWorld(seed);
const { input, consumeEdges } = createInput(canvas);

if (shotName) {
  stageShot(world, shotName);
  snapCamera(world); // staged scenes render one frozen frame: no time to pan
} else if (autopilot) {
  world.phase = PHASE_PLAY;
}

window.__game = world;
window.__captureDone = false;

let last = performance.now();
let acc = 0;
let elapsed = 0;
let frames = 0;

function applyEdges() {
  if (input.eat) eatBerry(world);
  if (input.fire) useCampfire(world);
  if (input.craft) craft(world, input.craft);
  if (input.eatMeat === 'raw') eatMeat(world, false);
  if (input.eatMeat === 'cooked') eatMeat(world, true);
  consumeEdges();
}

function stepOnce() {
  const useInput = autopilot && world.phase === PHASE_PLAY ? autopilotInput(world) : input;
  applyEdges();
  stepWorld(world, useInput, CFG.DT);
  // Drain one-frame sound events (hurt shakes the camera too).
  for (const ev of world.events) {
    playSound(ev);
    if (ev === 'hurt') addTrauma(0.55);
    if (ev === 'spear' || ev === 'wolfdie') addTrauma(0.25);
  }
  world.events.length = 0;
  elapsed += CFG.DT;
  if (duration > 0 && elapsed >= duration) window.__captureDone = true;
  // v5 — in shot mode, a win/over phase must not end the capture before
  // the image assets settle, or the screenshot shows code-fallback art
  // (the win shot sets PHASE_WIN at stage time, so this fired on frame 1).
  if ((world.phase === PHASE_OVER || world.phase === PHASE_WIN) && (!shotName || assetsReady())) window.__captureDone = true;
}

window.__stepOnce = () => {
  stepOnce();
  render(ctx, world, CFG.DT, lightCanvas);
  window.__probe = buildProbe(world);
};

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  acc += dt;
  while (acc >= CFG.DT) {
    stepOnce();
    acc -= CFG.DT;
  }
  render(ctx, world, dt, lightCanvas);
  window.__probe = buildProbe(world);
  frames += 1;
  // v5 — in shot mode, do not capture until the image assets have
  // settled (loaded or failed); a frame-2 capture would screenshot the
  // code-drawn fallback. The 300-frame cap keeps a hung load from
  // stalling the recorder forever (fallback art still renders).
  if (shotName && frames >= 2 && (assetsReady() || frames >= 300)) window.__captureDone = true;
  if (!manual && !window.__captureDone) requestAnimationFrame(frame);
  else if (window.__captureDone) render(ctx, world, CFG.DT, lightCanvas);
}

canvas.addEventListener('mousedown', unlockAudio);
window.addEventListener('keydown', (e) => {
  unlockAudio();
  if (e.code === 'Enter' && world.phase === PHASE_TITLE) world.phase = PHASE_PLAY;
  if (e.code === 'KeyM') toggleMute();
  if (e.code === 'KeyR' && (world.phase === PHASE_OVER || world.phase === PHASE_WIN)) {
    const fresh = createWorld(seed);
    Object.assign(world, fresh);
    world.phase = PHASE_PLAY;
  }
  if (e.code === 'KeyP' && world.phase === PHASE_PLAY) world.frozen = !world.frozen;
});
canvas.addEventListener('mousedown', () => {
  if (world.phase === PHASE_TITLE) world.phase = PHASE_PLAY;
});

if (!manual) requestAnimationFrame(frame);
else {
  render(ctx, world, CFG.DT, lightCanvas);
  window.__probe = buildProbe(world);
}
