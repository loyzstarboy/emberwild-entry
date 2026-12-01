// EMBERWILD sim — pure game logic, no DOM, no canvas. createWorld builds a
// seeded forest; stepWorld advances exactly DT seconds. Rendering reads this
// state and never mutates it, so the same seed + input stream replays
// byte-identical (the screenshot scenes rely on it).
import { CFG, SLOTS } from './config.js';
import { mulberry32, randInt, randRange } from './random.js';
import { worldEmber, emberRepelRadius, emberWolvesDrawn } from './state.js';

export const PHASE_TITLE = 'title';
export const PHASE_PLAY = 'play';
export const PHASE_OVER = 'over';
export const PHASE_WIN = 'win'; // survived 3 nights — dawn of day 4

export const NODE_TREE = 'tree';
export const NODE_ROCK = 'rock';
export const NODE_BUSH = 'bush';
export const NODE_GRASS = 'grass';

const TREE_HP = 3;
const ROCK_HP = 3;
const BUSH_HP = 1;
const GRASS_HP = 1;
const BUSH_REGROW = 90; // seconds before a picked bush berries again
const SPAWN_CLEAR = 260; // nothing spawns this close to the camp start

function emptyInventory() {
  const inv = {};
  for (const slot of SLOTS) inv[slot] = 0;
  return inv;
}

/** Scatter one resource node, kept out of the spawn clearing. */
function scatterNode(rng, kind, cx, cy, clear = SPAWN_CLEAR) {
  for (let tries = 0; tries < 40; tries += 1) {
    const x = randRange(rng, 80, CFG.WORLD_W - 80);
    const y = randRange(rng, 80, CFG.WORLD_H - 80);
    if (Math.hypot(x - cx, y - cy) > clear) {
      return {
        kind,
        x,
        y,
        hp: kind === NODE_TREE ? TREE_HP : kind === NODE_ROCK ? ROCK_HP : kind === NODE_BUSH ? BUSH_HP : GRASS_HP,
        maxHp: kind === NODE_TREE ? TREE_HP : kind === NODE_ROCK ? ROCK_HP : kind === NODE_BUSH ? BUSH_HP : GRASS_HP,
        regrowIn: 0,
        sway: rng() * Math.PI * 2, // per-node phase for wind sway
        size: randRange(rng, 0.85, 1.25),
      };
    }
  }
  return null;
}

export function createWorld(seed = 1337) {
  const rng = mulberry32(seed);
  const cx = CFG.WORLD_W / 2;
  const cy = CFG.WORLD_H / 2;
  const world = {
    seed,
    rng,
    tick: 0,
    phase: PHASE_TITLE,
    time: 0, // seconds since this run started
    dayT: 20, // seconds into the current day (starts in the morning)
    day: 1,
    raining: false,
    rainIn: randRange(rng, 90, 200), // first rain arrives later in day 1
    rainLeft: 0,
    rainedToday: false,
    wolvesSpawnedTonight: 0,
    player: {
      x: cx,
      y: cy,
      vx: 0,
      vy: 0,
      face: -Math.PI / 2, // facing up
      moving: false,
      hp: CFG.MAX_HP,
      hunger: CFG.MAX_HUNGER,
      warmth: CFG.MAX_WARMTH, // v6 — 3rd stat: the fire's stat, night chills it
      stamina: CFG.MAX_STAMINA, // v6 — 4th stat: the action stat, swings spend it
      swingT: 0, // >0 while a gather swing / attack animates
      swingKind: 'chop',
      pose: 'idle', // 'idle' | 'feed' (lean + log toward the fire) | 'chop' (wind-up) — staged shots freeze a pose
      hurtT: 0, // red flash timer after taking a hit
      inv: emptyInventory(),
      torchLit: false,
    },
    nodes: [],
    structures: [], // { kind: 'campfire' | 'shelter', x, y, fuel }
    // v6 — the camp is LIVED-IN (REEDLIGHT pattern): a thatched hut, a
    // beacon tower and a palisade fence ring the clearing, so the world
    // reads as a place someone built and keeps, not an empty forest.
    // Fixed offsets from the world centre (deterministic, seeded world).
    settlement: [
      { kind: 'hut', x: cx - 240, y: cy - 150 },
      { kind: 'beacon', x: cx + 220, y: cy - 130 },
      { kind: 'palisade', x: cx - 110, y: cy - 200 },
      { kind: 'palisade', x: cx + 110, y: cy - 200 },
    ],
    wolves: [],
    // v8 — RABBITS (the trap system's prey): small wild rabbits roam
    // the clearing's edge from day 1, fleeing from Ash, catchable by a
    // snare. A caught rabbit pays 1 raw meat + 50 score.
    rabbits: [],
    rabbitsSnared: 0,
    particles: [], // { x, y, vx, vy, life, maxLife, color, size, kind }
    floaters: [], // { x, y, text, life, color } — "+1 Wood", damage numbers
    messages: [], // { text, life } — event log, bottom-left
    events: [], // one-frame sound/feel triggers, drained by main.js
    gathered: 0,
    crafted: 0,
    wolvesSlain: 0,
    kills: 0,
    bestDay: 1,
    frozen: false,
    zoom: 1, // render zoom (staged shots zoom in; normal play is 1)
    shot: null, // staged scene name ('cover' | 'gather' | 'build' | 'win')
    camera: null, // set by the renderer each frame (probe reads it)
    layout: null, // set by the renderer each frame (probe reads it)
    // Precomputed decoration so the render never rolls dice per frame.
    groundDots: [],
    leaves: [], // fallen leaves — autumn litter on the forest floor
    pebbles: [], // small grey stones, ground scale
    stars: [],
    clouds: [],
    pond: null, // { x, y, rx, ry } — a still pond in the NW forest
    paths: [], // dirt paths radiating from the clearing
    terrainPatches: [], // large soft light/dark ground patches
    fireflies: [], // night fireflies, drawn only when dark
    lanterns: [], // lantern posts — a second light source (v4, staged in shots.js)
  };

  // v7 — MAPPING: trees keep a WIDER clear radius (340) than rocks/
  // bushes/grass (260), so the camp clearing reads as a deliberate
  // open space ringed by forest, not a lawn with trees sprinkled on it.
  for (let i = 0; i < CFG.TREES; i += 1) {
    const n = scatterNode(rng, NODE_TREE, cx, cy, 340);
    if (n) world.nodes.push(n);
  }
  for (let i = 0; i < CFG.ROCKS; i += 1) {
    const n = scatterNode(rng, NODE_ROCK, cx, cy);
    if (n) world.nodes.push(n);
  }
  for (let i = 0; i < CFG.BUSHES; i += 1) {
    const n = scatterNode(rng, NODE_BUSH, cx, cy);
    if (n) world.nodes.push(n);
  }
  for (let i = 0; i < CFG.GRASS; i += 1) {
    const n = scatterNode(rng, NODE_GRASS, cx, cy);
    if (n) world.nodes.push(n);
  }
  for (let i = 0; i < CFG.GROUND_DOTS; i += 1) {
    world.groundDots.push({
      x: rng() * CFG.WORLD_W,
      y: rng() * CFG.WORLD_H,
      r: randRange(rng, 2, 7),
      shade: rng(),
    });
  }
  // v4 — the forest floor is litter, not a lawn: fallen leaves (warm
  // autumn tones, each with its own rotation) and small pebbles. Seeded,
  // so the same seed grows the same floor.
  const LEAF_COLORS = ['#b5762e', '#c98a3a', '#8a6b32', '#a85a28', '#7d5a2e'];
  for (let i = 0; i < 150; i += 1) {
    world.leaves.push({
      x: rng() * CFG.WORLD_W,
      y: rng() * CFG.WORLD_H,
      rot: rng() * Math.PI,
      r: randRange(rng, 2.5, 5),
      color: LEAF_COLORS[Math.floor(rng() * LEAF_COLORS.length)],
    });
  }
  for (let i = 0; i < 80; i += 1) {
    world.pebbles.push({
      x: rng() * CFG.WORLD_W,
      y: rng() * CFG.WORLD_H,
      r: randRange(rng, 1.5, 3.5),
    });
  }
  for (let i = 0; i < FLOWERS_COUNT(rng); i += 1) {
    world.groundDots.push({
      x: rng() * CFG.WORLD_W,
      y: rng() * CFG.WORLD_H,
      r: 3,
      shade: 2, // flower marker
      petal: randPickColor(rng),
    });
  }
  for (let i = 0; i < CFG.STARS; i += 1) {
    world.stars.push({ x: rng() * CFG.VIEW_W, y: rng() * CFG.VIEW_H * 0.6, tw: rng() * Math.PI * 2 });
  }
  for (let i = 0; i < 6; i += 1) {
    world.clouds.push({
      x: rng() * CFG.WORLD_W,
      y: rng() * CFG.WORLD_H * 0.5,
      speed: randRange(rng, 4, 10),
      scale: randRange(rng, 0.8, 1.6),
    });
  }
  // A still pond in the NW forest + dirt paths out of the clearing + soft
  // terrain patches, so the world reads as a place, not a lawn.
  world.pond = {
    x: cx - randRange(rng, 700, 900),
    y: cy - randRange(rng, 500, 700),
    rx: randRange(rng, 150, 190),
    ry: randRange(rng, 90, 120),
  };
  // v7 — MAPPING: the paths are no longer random angles — they point
  // at LANDMARKS, so the world reads as intentional: path 1 to the
  // pond (NW), path 2 to the SE forest, path 3 to the SW forest. The
  // camp connects to somewhere, it is not a random scatter.
  const pondAngle = Math.atan2(world.pond.y - cy, world.pond.x - cx);
  for (const a of [pondAngle, 0.7, 2.4]) {
    world.paths.push({
      x: cx + Math.cos(a) * 260,
      y: cy + Math.sin(a) * 190,
      rx: randRange(rng, 150, 210),
      ry: randRange(rng, 26, 40),
      rot: a,
    });
  }
  for (let i = 0; i < 8; i += 1) {
    // v4 — patches have a TONE now (moss / dark loam / dry grass), so the
    // ground reads as varied terrain, not one flat green.
    const tones = ['moss', 'loam', 'dry', 'moss', 'loam', 'dry', 'moss', 'loam'];
    world.terrainPatches.push({
      x: rng() * CFG.WORLD_W,
      y: rng() * CFG.WORLD_H,
      rx: randRange(rng, 260, 480),
      ry: randRange(rng, 180, 320),
      light: rng() < 0.5,
      tone: tones[i],
    });
  }
  for (let i = 0; i < 64; i += 1) {
    world.fireflies.push({
      x: cx + randRange(rng, -420, 420),
      y: cy + randRange(rng, -300, 300),
      ph: rng() * Math.PI * 2,
    });
  }
  // Two dense forest patches — the world has thickets, not just scatter.
  for (let c = 0; c < 2; c += 1) {
    const px = rng() * CFG.WORLD_W;
    const py = rng() * CFG.WORLD_H;
    if (Math.hypot(px - cx, py - cy) < SPAWN_CLEAR + 120) continue;
    for (let i = 0; i < 7; i += 1) {
      world.nodes.push({
        kind: NODE_TREE,
        x: px + randRange(rng, -70, 70),
        y: py + randRange(rng, -50, 50),
        hp: TREE_HP,
        maxHp: TREE_HP,
        regrowIn: 0,
        sway: rng() * Math.PI * 2,
        size: randRange(rng, 1.0, 1.5),
      });
    }
  }
  // v7 — MAPPING: two more groves at FIXED positions (NE + SW of the
  // clearing), so the forest reads as deliberate groves around a clear
  // camp, not random scatter. Fixed = the same grove in every shot.
  for (const g of [{ x: cx + 420, y: cy - 280 }, { x: cx - 440, y: cy + 260 }]) {
    for (let i = 0; i < 6; i += 1) {
      world.nodes.push({
        kind: NODE_TREE,
        x: g.x + randRange(rng, -70, 70),
        y: g.y + randRange(rng, -50, 50),
        hp: TREE_HP,
        maxHp: TREE_HP,
        regrowIn: 0,
        sway: rng() * Math.PI * 2,
        size: randRange(rng, 1.0, 1.5),
      });
    }
  }
  // v8 — RABBITS: four rabbits roam the clearing's edge from day 1
  // (seeded, so the same seed grows the same warren). They keep their
  // distance from the camp (SPAWN_CLEAR) but stay close enough to
  // wander into a snare. Each rabbit hops between pauses; when Ash
  // comes close it flees. A snare's catch is a real world event.
  for (let i = 0; i < CFG.RABBIT_COUNT; i += 1) {
    const a = randRange(rng, 0, Math.PI * 2);
    const d = randRange(rng, SPAWN_CLEAR + 40, SPAWN_CLEAR + 220);
    world.rabbits.push({
      x: cx + Math.cos(a) * d,
      y: cy + Math.sin(a) * d * 0.7,
      vx: 0,
      vy: 0,
      face: rng() < 0.5 ? 1 : -1, // 1 = faces right, -1 = faces left
      hopT: randRange(rng, 0, 2), // seconds until the next hop
      hopPh: rng() * Math.PI * 2, // hop bob phase
    });
  }
  return world;
}

function FLOWERS_COUNT(rng) {
  return 34 + Math.floor(rng() * 10);
}

function randPickColor(rng) {
  const colors = ['#e58bb1', '#f2d06b', '#c9a7eb', '#ffffff'];
  return colors[Math.floor(rng() * colors.length)];
}

/** 0 = full day, 1 = full night. Dusk and dawn interpolate between them. */
export function nightFactor(world) {
  const t = world.dayT;
  if (t < CFG.DAY_END) return 0;
  if (t < CFG.DUSK_END) return (t - CFG.DAY_END) / (CFG.DUSK_END - CFG.DAY_END);
  if (t < CFG.NIGHT_END) return 1;
  return 1 - (t - CFG.NIGHT_END) / (CFG.DAY_LENGTH - CFG.NIGHT_END);
}

export function isNight(world) {
  return nightFactor(world) > 0.6;
}

function addMessage(world, text) {
  world.messages.push({ text, life: 6 });
  if (world.messages.length > 4) world.messages.shift();
}

function addFloater(world, x, y, text, color) {
  world.floaters.push({ x, y, text, life: 1.1, color });
}

function burst(world, x, y, color, count, speed) {
  for (let i = 0; i < count; i += 1) {
    const a = world.rng() * Math.PI * 2;
    const s = randRange(world.rng, speed * 0.3, speed);
    world.particles.push({
      x, y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s - 30,
      life: randRange(world.rng, 0.35, 0.8),
      maxLife: 0.8,
      color,
      size: randRange(world.rng, 2, 4.5),
      kind: 'chip',
    });
  }
}

function smoke(world, x, y) {
  world.particles.push({
    x: x + randRange(world.rng, -6, 6),
    y: y - 8,
    vx: randRange(world.rng, -6, 6),
    vy: randRange(world.rng, -34, -20),
    life: randRange(world.rng, 1.2, 2),
    maxLife: 2,
    color: 'rgba(200,200,200,0.5)',
    size: randRange(world.rng, 5, 9),
    kind: 'smoke',
  });
}

function nearestNode(world, x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const n of world.nodes) {
    if (n.hp <= 0) continue;
    const d = Math.hypot(n.x - x, n.y - y);
    if (d < bestD) {
      bestD = d;
      best = n;
    }
  }
  return best;
}

function nearestWolf(world, x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const w of world.wolves) {
    const d = Math.hypot(w.x - x, w.y - y);
    if (d < bestD) {
      bestD = d;
      best = w;
    }
  }
  return best;
}

function nearestStructure(world, kind, x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const s of world.structures) {
    if (s.kind !== kind) continue;
    const d = Math.hypot(s.x - x, s.y - y);
    if (d < bestD) {
      bestD = d;
      best = s;
    }
  }
  return best;
}

function insideShelter(world) {
  const p = world.player;
  return nearestStructure(world, 'shelter', p.x, p.y, 95) !== null;
}

function nearCampfire(world) {
  const p = world.player;
  return nearestStructure(world, 'campfire', p.x, p.y, 130) !== null;
}

/** Spend the recipe if the player can afford it; returns true on success. */
export function canAfford(world, recipe) {
  const inv = world.player.inv;
  for (const key of Object.keys(recipe)) {
    if (inv[key] < recipe[key]) return false;
  }
  return true;
}

export function craft(world, name) {
  const recipe = CFG.RECIPES[name];
  if (!recipe || !canAfford(world, recipe)) return false;
  const p = world.player;
  for (const key of Object.keys(recipe)) p.inv[key] -= recipe[key];
  if (name === 'campfire') {
    world.structures.push({ kind: 'campfire', x: p.x + 46, y: p.y + 30, fuel: CFG.CAMPFIRE_FUEL, ember: 1 });
    addMessage(world, 'Campfire built — its light keeps the wolves back.');
  } else if (name === 'shelter') {
    world.structures.push({ kind: 'shelter', x: p.x - 70, y: p.y + 40, fuel: 0 });
    addMessage(world, 'Shelter raised — rest here at night to heal.');
  } else if (name === 'torch') {
    p.inv.torch += 1;
    p.torchLit = true;
    addMessage(world, 'Torch lit — a small circle of safety.');
  } else if (name === 'spear') {
    p.inv.spear += 1;
    addMessage(world, 'Spear crafted — now you can fight back.');
  } else if (name === 'snare') {
    // v8 — the trap: a rope loop staked in the ground, set a short walk
    // from Ash. It waits armed; stepStructures tries the catch.
    world.structures.push({ kind: 'snare', x: p.x - 40, y: p.y + 50, armed: true, catchIn: CFG.SNARE_CATCH_TIME, caughtRabbit: false });
    addMessage(world, 'Snare set — a rabbit will wander in.');
  }
  world.crafted += 1;
  world.events.push('craft');
  burst(world, p.x, p.y - 10, '#ffd166', 10, 120);
  return true;
}

export function eatBerry(world) {
  const p = world.player;
  if (p.inv.berry <= 0) return false;
  p.inv.berry -= 1;
  p.hunger = Math.min(CFG.MAX_HUNGER, p.hunger + CFG.BERRY_HUNGER);
  addFloater(world, p.x, p.y - 34, `+${CFG.BERRY_HUNGER} hunger`, '#7dc383');
  world.events.push('eat');
  return true;
}

export function eatMeat(world, cooked) {
  const p = world.player;
  const key = cooked ? 'cooked' : 'meat';
  if (p.inv[key] <= 0) return false;
  p.inv[key] -= 1;
  if (cooked) {
    p.hunger = Math.min(CFG.MAX_HUNGER, p.hunger + CFG.COOKED_MEAT_HUNGER);
    p.hp = Math.min(CFG.MAX_HP, p.hp + CFG.COOKED_MEAT_HP);
    addFloater(world, p.x, p.y - 34, `+${CFG.COOKED_MEAT_HUNGER} hunger  +${CFG.COOKED_MEAT_HP} hp`, '#ffb347');
  } else {
    p.hunger = Math.min(CFG.MAX_HUNGER, p.hunger + CFG.RAW_MEAT_HUNGER);
    p.hp = Math.max(0, p.hp + CFG.RAW_MEAT_HP);
    addFloater(world, p.x, p.y - 34, `+${CFG.RAW_MEAT_HUNGER} hunger  ${CFG.RAW_MEAT_HP} hp`, '#d97b6c');
    addMessage(world, 'Raw meat fills the belly but bites back. Cook it at a fire.');
  }
  world.events.push('eat');
  return true;
}

/** At a campfire: cook raw meat first, else feed the fire a log. */
export function useCampfire(world) {
  const p = world.player;
  const fire = nearestStructure(world, 'campfire', p.x, p.y, 130);
  if (!fire) return false;
  if (p.inv.meat > 0) {
    p.inv.meat -= 1;
    p.inv.cooked += 1;
    addFloater(world, fire.x, fire.y - 30, 'Cooked meat!', '#ffb347');
    addMessage(world, 'Meat sizzles over the fire. Safe to eat now.');
    world.events.push('cook');
    return true;
  }
  if (p.inv.wood > 0) {
    p.inv.wood -= 1;
    fire.fuel += CFG.WOOD_FUEL;
    // FEED THE EMBER: every log raises the ember level (cap 5) — a wider
    // ring of light, and one more wolf drawn to it.
    if ((fire.ember || 1) < CFG.EMBER_MAX) {
      fire.ember = (fire.ember || 1) + 1;
      addFloater(world, fire.x, fire.y - 46, `EMBER LV ${fire.ember} — brighter light, more wolves`, '#ffb347');
      addMessage(world, `Ember grows to LV ${fire.ember} — the light reaches further, and the wolves notice.`);
    } else {
      addFloater(world, fire.x, fire.y - 30, `+${CFG.WOOD_FUEL}s fire`, '#ffb347');
    }
    world.events.push('feed');
    return true;
  }
  addMessage(world, 'The fire needs wood — or raw meat to cook.');
  return false;
}

function spawnWolf(world) {
  const p = world.player;
  const a = world.rng() * Math.PI * 2;
  const d = randRange(world.rng, 620, 780);
  const x = Math.max(60, Math.min(CFG.WORLD_W - 60, p.x + Math.cos(a) * d));
  const y = Math.max(60, Math.min(CFG.WORLD_H - 60, p.y + Math.sin(a) * d));
  const alpha = world.day >= 2 && world.wolvesSlain >= 2 && world.wolves.length === 0;
  world.wolves.push({
    x, y,
    hp: alpha ? CFG.WOLF_HP * 2 : CFG.WOLF_HP,
    maxHp: alpha ? CFG.WOLF_HP * 2 : CFG.WOLF_HP,
    alpha,
    state: 'stalk',
    atkCd: 0,
    growlT: randRange(world.rng, 1, 4),
    hurtT: 0,
    leap: 0, // 1 = frozen mid-leap (staged action shot): stretched, legs out, jaw open
    crouch: 0, // 1 = low stalk: body down, head forward
    flip: 0, // 1 = face left instead of right (staged shots only)
  });
  world.wolvesSpawnedTonight += 1;
  addMessage(world, alpha ? 'An EMBER BEHEMOTH stalks the light — bigger, older, hungrier.' : 'Eyes in the dark. Something is circling.');
  world.events.push('growl');
}

function hurtPlayer(world, dmg, fromX, fromY) {
  const p = world.player;
  if (p.hp <= 0) return;
  p.hp = Math.max(0, p.hp - dmg);
  p.hurtT = 0.45;
  const d = Math.max(1, Math.hypot(p.x - fromX, p.y - fromY));
  p.x += ((p.x - fromX) / d) * 26;
  p.y += ((p.y - fromY) / d) * 26;
  p.x = Math.max(24, Math.min(CFG.WORLD_W - 24, p.x));
  p.y = Math.max(24, Math.min(CFG.WORLD_H - 24, p.y));
  addFloater(world, p.x, p.y - 34, `-${dmg}`, '#ff5a5a');
  world.events.push('hurt');
  burst(world, p.x, p.y, '#ff5a5a', 8, 140);
  if (p.hp <= 0) {
    world.phase = PHASE_OVER;
    world.bestDay = Math.max(world.bestDay, world.day);
    world.events.push('death');
  }
}

function gatherSwing(world) {
  const p = world.player;
  const wolf = nearestWolf(world, p.x, p.y, CFG.REACH + 14);
  if (wolf) {
    // Strike: spear hits hard, bare hands barely scratch.
    const dmg = p.inv.spear > 0 ? CFG.SPEAR_DAMAGE : CFG.PUNCH_DAMAGE;
    wolf.hp -= dmg;
    wolf.hurtT = 0.25;
    const d = Math.max(1, Math.hypot(wolf.x - p.x, wolf.y - p.y));
    wolf.x += ((wolf.x - p.x) / d) * (p.inv.spear > 0 ? CFG.SPEAR_KNOCKBACK * CFG.DT * 10 : 60);
    wolf.y += ((wolf.y - p.y) / d) * (p.inv.spear > 0 ? CFG.SPEAR_KNOCKBACK * CFG.DT * 10 : 60);
    addFloater(world, wolf.x, wolf.y - 26, `-${dmg}`, '#ffd166');
    burst(world, wolf.x, wolf.y, '#ffd166', 7, 150);
    world.events.push(p.inv.spear > 0 ? 'spear' : 'punch');
    if (wolf.hp <= 0) {
      world.wolves = world.wolves.filter((w) => w !== wolf);
      world.wolvesSlain += 1;
      world.kills += 1;
      p.inv.meat += 1;
      addMessage(world, 'Wolf down. +1 raw meat — cook it before eating.');
      addFloater(world, wolf.x, wolf.y - 40, '+1 meat', '#d97b6c');
      burst(world, wolf.x, wolf.y, '#c9d1d9', 16, 180);
      world.events.push('wolfdie');
    }
    return;
  }
  const node = nearestNode(world, p.x, p.y, CFG.REACH);
  if (!node) return;
  node.hp -= 1;
  p.swingKind = node.kind === NODE_TREE ? 'chop' : node.kind === NODE_ROCK ? 'mine' : 'pick';
  world.events.push(node.kind === NODE_TREE ? 'chop' : node.kind === NODE_ROCK ? 'mine' : 'pick');
  const colors = { tree: '#8a5a2b', rock: '#9aa3ad', bush: '#e5484d', grass: '#7dc383' };
  burst(world, node.x, node.y - 10, colors[node.kind], 8, 130);
  if (node.hp > 0) return;
  const yields = { tree: ['wood', 2], rock: ['stone', 2], bush: ['berry', 2], grass: ['fiber', 2] };
  const [item, amount] = yields[node.kind];
  p.inv[item] += amount;
  world.gathered += amount;
  addFloater(world, node.x, node.y - 30, `+${amount} ${item}`, '#ffffff');
  world.events.push('pickup');
  if (node.kind === NODE_BUSH) {
    node.regrowIn = BUSH_REGROW; // bush stays, berries grow back
    node.hp = BUSH_HP;
  }
}

function stepPlayer(world, input, dt) {
  const p = world.player;
  let mx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let my = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  if (mx !== 0 && my !== 0) {
    mx *= Math.SQRT1_2;
    my *= Math.SQRT1_2;
  }
  p.moving = mx !== 0 || my !== 0;
  if (p.moving) p.face = Math.atan2(my, mx);
  p.x = Math.max(24, Math.min(CFG.WORLD_W - 24, p.x + mx * CFG.PLAYER_SPEED * dt));
  p.y = Math.max(24, Math.min(CFG.WORLD_H - 24, p.y + my * CFG.PLAYER_SPEED * dt));
  // Soft collision: trees and rocks push the player out of their trunk.
  for (const n of world.nodes) {
    if (n.hp <= 0 || (n.kind !== NODE_TREE && n.kind !== NODE_ROCK)) continue;
    const dx = p.x - n.x;
    const dy = p.y - n.y;
    const d = Math.hypot(dx, dy);
    const min = n.kind === NODE_TREE ? 30 : 34;
    if (d > 0 && d < min) {
      p.x = n.x + (dx / d) * min;
      p.y = n.y + (dy / d) * min;
    }
  }
  if (p.swingT > 0) p.swingT -= dt;
  if (p.hurtT > 0) p.hurtT -= dt;
  if (input.action && p.swingT <= 0) {
    // v6 — every swing costs stamina; exhausted (below 25) you swing
    // slower. The cost is charged here, the regen in stepNeeds.
    p.swingT = CFG.SWING_TIME * (p.stamina < 25 ? 1.5 : 1);
    p.stamina = Math.max(0, p.stamina - CFG.STAMINA_COST_SWING);
    gatherSwing(world);
  }
}

function stepWolves(world, dt) {
  const p = world.player;
  for (const w of world.wolves) {
    if (w.hurtT > 0) w.hurtT -= dt;
    if (w.atkCd > 0) w.atkCd -= dt;
    if (w.growlT > 0) {
      w.growlT -= dt;
      if (w.growlT <= 0) {
        w.growlT = randRange(world.rng, 5, 11);
        world.events.push('growl');
      }
    }
    const dx = p.x - w.x;
    const dy = p.y - w.y;
    const d = Math.hypot(dx, dy);
    // Firelight is a wall: wolves circle it, they never cross it. The
    // wall's radius IS the ember's light — a brighter ember pushes the
    // wall out, and draws the wolves faster toward it.
    const ember = worldEmber(world);
    const repelR = ember > 0 ? emberRepelRadius(ember) : CFG.FIRE_REPEL_RADIUS;
    let blocked = false;
    for (const s of world.structures) {
      if (s.kind !== 'campfire' || s.fuel <= 0) continue;
      if (Math.hypot(p.x - s.x, p.y - s.y) < repelR && Math.hypot(w.x - s.x, w.y - s.y) < repelR + 30) {
        blocked = true;
      }
    }
    if (p.torchLit && p.inv.torch > 0 && d < CFG.TORCH_REPEL_RADIUS) blocked = true;
    const speed = (w.alpha ? CFG.WOLF_SPEED * 1.15 : CFG.WOLF_SPEED) * (1 + CFG.EMBER_SPEED_PER * Math.max(0, ember - 1));
    if (d > 52 && !blocked) {
      w.x += (dx / d) * speed * dt;
      w.y += (dy / d) * speed * dt;
      w.state = 'stalk';
    } else if (d > 52 && blocked) {
      // Circle the firelight, looking for an opening.
      const ang = Math.atan2(dy, dx) + dt * 0.7;
      const r = Math.max(d, repelR * 0.9);
      w.x = p.x - Math.cos(ang) * r;
      w.y = p.y - Math.sin(ang) * r;
      w.state = 'stalk';
    } else {
      w.state = 'attack';
      if (w.atkCd <= 0 && p.hp > 0) {
        w.atkCd = CFG.WOLF_ATTACK_CD;
        hurtPlayer(world, CFG.WOLF_DAMAGE, w.x, w.y);
      }
    }
  }
}

function stepDayNight(world, dt) {
  const wasNight = isNight(world);
  world.dayT += dt;
  if (world.dayT >= CFG.DAY_LENGTH) {
    world.dayT -= CFG.DAY_LENGTH;
    world.day += 1;
    world.wolvesSpawnedTonight = 0;
    world.rainedToday = false;
    addMessage(world, `Day ${world.day} — you survived the night.`);
    world.events.push('dawn');
    // Survived 3 nights: dawn of day 4 is the victory.
    if (world.day >= CFG.WIN_DAY) {
      world.phase = PHASE_WIN;
      world.bestDay = Math.max(world.bestDay, world.day);
      world.events.push('win');
    }
  }
  // Rain schedule: one shower most days, starting mid-day.
  if (!world.raining && !world.rainedToday && world.dayT > 60 && world.dayT < CFG.DAY_END) {
    world.rainIn -= dt;
    if (world.rainIn <= 0) {
      if (world.rng() < CFG.RAIN_CHANCE) {
        world.raining = true;
        world.rainLeft = randRange(world.rng, 25, 60);
        addMessage(world, 'Rain moves in — the fire burns lower.');
        world.events.push('rain');
      }
      world.rainedToday = true;
    }
  }
  if (world.raining) {
    world.rainLeft -= dt;
    if (world.rainLeft <= 0) world.raining = false;
  }
  // Night spawns: wolves arrive after dusk, up to the night's quota.
  // The ember draws them: every ember level above 1 adds +1 wolf.
  const night = isNight(world);
  const ember = worldEmber(world);
  const quota = Math.min(6, Math.min(4, CFG.WOLF_SPAWN_PER_NIGHT + world.day - 1) + emberWolvesDrawn(ember));
  if (night && world.wolvesSpawnedTonight < quota && world.wolves.length < quota) {
    if (world.rng() < dt * 0.25) spawnWolf(world);
  }
  if (wasNight && !night) {
    // Dawn clears the field: surviving wolves melt back into the trees.
    world.wolves = [];
  }
}

function stepNeeds(world, dt) {
  const p = world.player;
  const sheltered = insideShelter(world);
  const drain = sheltered && isNight(world) ? CFG.HUNGER_DRAIN * 0.5 : CFG.HUNGER_DRAIN;
  p.hunger = Math.max(0, p.hunger - drain * dt);
  if (p.hunger <= 0) {
    p.hp = Math.max(0, p.hp - CFG.STARVE_DPS * dt);
    if (p.hp <= 0 && world.phase !== PHASE_OVER) {
      world.phase = PHASE_OVER;
      world.bestDay = Math.max(world.bestDay, world.day);
      world.events.push('death');
    }
  } else if (p.hunger > 70) {
    p.hp = Math.min(CFG.MAX_HP, p.hp + CFG.REGEN_DPS * dt);
  }
  if (sheltered && isNight(world)) {
    p.hp = Math.min(CFG.MAX_HP, p.hp + CFG.SHELTER_HEAL_DPS * dt);
  }
  // v6 — WARMTH: the night chills, the ember warms. Near a lit campfire
  // the cold cannot touch you; inside a shelter at night you warm up
  // slowly. At 0 warmth the cold bites hp, like starving — Warmth is a
  // survival stat, not a decoration.
  const nearFire = world.structures.some((s) => s.kind === 'campfire' && s.fuel > 0
    && Math.hypot(s.x - p.x, s.y - p.y) < emberRepelRadius(s.ember || 1));
  if (isNight(world)) p.warmth = Math.max(0, p.warmth - CFG.WARMTH_DRAIN_NIGHT * dt);
  else p.warmth = Math.max(0, p.warmth - CFG.WARMTH_DRAIN_DAY * dt);
  if (nearFire) p.warmth = Math.min(CFG.MAX_WARMTH, p.warmth + CFG.WARMTH_GAIN_FIRE * dt);
  if (sheltered && isNight(world)) p.warmth = Math.min(CFG.MAX_WARMTH, p.warmth + CFG.WARMTH_GAIN_SHELTER * dt);
  if (p.warmth <= 0) p.hp = Math.max(0, p.hp - CFG.COLD_DPS * dt);
  // v6 — STAMINA: it comes back while you are not swinging — fast
  // standing still, slower on the move. (The cost is charged when a
  // swing starts, in stepPlayer.)
  if (p.swingT <= 0) {
    const regen = p.moving ? CFG.STAMINA_REGEN_MOVE : CFG.STAMINA_REGEN_IDLE;
    p.stamina = Math.min(CFG.MAX_STAMINA, p.stamina + regen * dt);
  }
  // Death: hp 0 from any cause (starving or freezing) ends the run.
  if (p.hp <= 0 && world.phase !== PHASE_OVER) {
    world.phase = PHASE_OVER;
    world.bestDay = Math.max(world.bestDay, world.day);
    world.events.push('death');
  }
}

function stepStructures(world, dt) {
  for (const s of world.structures) {
    if (s.kind === 'campfire') {
      s.fuel -= dt * (world.raining ? 1.6 : 1); // rain eats the fire faster
      if (s.fuel > 0 && world.rng() < dt * 6) smoke(world, s.x, s.y - 6);
      if (s.fuel <= 0) s.fuel = 0;
    }
  }
  // Bushes regrow their berries.
  for (const n of world.nodes) {
    if (n.kind === NODE_BUSH && n.regrowIn > 0) {
      n.regrowIn -= dt;
      if (n.regrowIn <= 0) {
        n.hp = BUSH_HP;
        n.regrowIn = 0;
      }
    }
  }
  // v8 — SNARES: an armed snare waits, then tries to catch the nearest
  // rabbit inside SNARE_CATCH_RADIUS. A catch is a real world event:
  // the rabbit is gone, the snare is sprung, the meat is yours.
  for (const s of world.structures) {
    if (s.kind !== 'snare' || !s.armed) continue;
    s.catchIn -= dt;
    if (s.catchIn > 0) continue;
    let best = null;
    let bestD = CFG.SNARE_CATCH_RADIUS;
    for (const r of world.rabbits) {
      const d = Math.hypot(r.x - s.x, r.y - s.y);
      if (d < bestD) { best = r; bestD = d; }
    }
    if (best) {
      world.rabbits.splice(world.rabbits.indexOf(best), 1);
      world.rabbitsSnared += 1;
      world.player.inv.meat += 1;
      s.armed = false;
      s.caughtRabbit = true;
      addMessage(world, 'Snare caught a rabbit! +1 raw meat.');
      addFloater(world, s.x, s.y - 24, '+1 meat', '#ffb347');
      burst(world, s.x, s.y - 8, '#d9a066', 8, 90);
      world.events.push('catch');
    } else {
      s.catchIn = CFG.SNARE_CATCH_TIME;
    }
  }
}

// v8 — RABBITS: each rabbit hops between pauses and flees from Ash.
// A hop is a short burst in a direction; fleeing is a hop away from
// the player. The hop bob (hopPh) is read by the renderer.
function stepRabbits(world, dt) {
  const p = world.player;
  for (const r of world.rabbits) {
    r.hopPh += dt * 6;
    r.hopT -= dt;
    if (r.hopT > 0) continue;
    const d = Math.hypot(p.x - r.x, p.y - r.y);
    let a;
    if (d < 130) {
      // Flee: hop away from the player.
      a = Math.atan2(r.y - p.y, r.x - p.x);
      r.hopT = randRange(world.rng, 0.4, 0.9);
    } else {
      // Wander: a hop in a random direction, then a pause.
      a = randRange(world.rng, 0, Math.PI * 2);
      r.hopT = randRange(world.rng, 1.2, 3.0);
    }
    r.vx = Math.cos(a) * 90;
    r.vy = Math.sin(a) * 90;
    r.face = r.vx >= 0 ? 1 : -1;
  }
  // Hops glide to a stop between hops (per-second decay, ~0.5 s a hop).
  for (const r of world.rabbits) {
    r.x += r.vx * dt;
    r.y += r.vy * dt;
    const decay = Math.pow(0.05, dt);
    r.vx *= decay;
    r.vy *= decay;
    r.x = Math.max(40, Math.min(CFG.WORLD_W - 40, r.x));
    r.y = Math.max(40, Math.min(CFG.WORLD_H - 40, r.y));
  }
}

function stepParticles(world, dt) {
  for (let i = world.particles.length - 1; i >= 0; i -= 1) {
    const pt = world.particles[i];
    pt.life -= dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    if (pt.kind === 'chip') pt.vy += 260 * dt;
    if (pt.life <= 0) world.particles.splice(i, 1);
  }
  for (let i = world.floaters.length - 1; i >= 0; i -= 1) {
    const f = world.floaters[i];
    f.life -= dt;
    f.y -= 26 * dt;
    if (f.life <= 0) world.floaters.splice(i, 1);
  }
  for (let i = world.messages.length - 1; i >= 0; i -= 1) {
    world.messages[i].life -= dt;
    if (world.messages[i].life <= 0) world.messages.splice(i, 1);
  }
  // Clouds drift, always.
  for (const c of world.clouds) {
    c.x += c.speed * dt;
    if (c.x > CFG.WORLD_W + 200) c.x = -200;
  }
}

/** Advance the sim one fixed step. Input is the frame's input snapshot. */
export function stepWorld(world, input, dt = CFG.DT) {
  if (world.phase !== PHASE_PLAY || world.frozen) return;
  world.tick += 1;
  world.time += dt;
  stepDayNight(world, dt);
  stepPlayer(world, input, dt);
  stepWolves(world, dt);
  stepRabbits(world, dt);
  stepNeeds(world, dt);
  stepStructures(world, dt);
  stepParticles(world, dt);
  if (world.phase === PHASE_OVER) {
    world.bestDay = Math.max(world.bestDay, world.day);
  }
}

/** Deterministic snapshot string: two runs with the same seed + inputs match. */
export function snapshot(world) {
  const p = world.player;
  return [
    world.tick,
    Math.round(p.x),
    Math.round(p.y),
    Math.round(p.hp * 10),
    Math.round(p.hunger * 10),
    Math.round(p.warmth * 10),
    Math.round(p.stamina * 10),
    world.day,
    Math.round(world.dayT * 10),
    world.nodes.reduce((s, n) => s + n.hp, 0),
    world.wolves.length,
    world.structures.length,
    world.gathered,
    world.wolvesSlain,
  ].join('|');
}
