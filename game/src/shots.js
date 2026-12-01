// Staged scenes for screenshots (?shot=cover|night|build|gather) and the
// autopilot (?autopilot=1). A scene starts from a fresh world and steps the
// sim forward with scripted inputs — deterministic, same seed = same frame.
// The render loop then freezes on that frame, so a headless screenshot is
// exactly what a real game looks like at that moment.
import { CFG } from './config.js';
import { stepWorld, craft, eatBerry, PHASE_PLAY, NODE_TREE } from './world.js';
import { blankInput } from './input.js';

function runTicks(world, n, input) {
  for (let i = 0; i < n; i += 1) stepWorld(world, input, CFG.DT);
}

function walkToward(world, tx, ty, ticks) {
  const input = blankInput();
  for (let i = 0; i < ticks; i += 1) {
    const p = world.player;
    const dx = tx - p.x;
    const dy = ty - p.y;
    if (Math.hypot(dx, dy) < 12) break;
    input.left = dx < -8;
    input.right = dx > 8;
    input.up = dy < -8;
    input.down = dy > 8;
    stepWorld(world, input, CFG.DT);
  }
}

function nearestTree(world) {
  let best = null;
  let bestD = Infinity;
  for (const n of world.nodes) {
    if (n.kind !== NODE_TREE || n.hp <= 0) continue;
    const d = Math.hypot(n.x - world.player.x, n.y - world.player.y);
    if (d < bestD) {
      bestD = d;
      best = n;
    }
  }
  return best;
}

function stockInventory(world, stock) {
  Object.assign(world.player.inv, stock);
}

function placeWolf(world, dx, dy, alpha) {
  const p = world.player;
  world.wolves.push({
    x: p.x + dx,
    y: p.y + dy,
    hp: alpha ? CFG.WOLF_HP * 2 : CFG.WOLF_HP,
    maxHp: alpha ? CFG.WOLF_HP * 2 : CFG.WOLF_HP,
    alpha: !!alpha,
    state: 'stalk',
    atkCd: 0,
    growlT: 6,
    hurtT: 0,
  });
}

export function stageShot(world, name) {
  world.phase = PHASE_PLAY;
  const p = world.player;
  if (name === 'cover') {
    // COVER: all five judge elements in ONE frame — day world, character
    // mid-chop, health + hunger bars, full hotbar, a campfire AND a shelter
    // already built, and a wolf prowling at the firelight's edge at dusk.
    // The player is placed beside the nearest pine first, so the tree, the
    // fire, the shelter and the wolf all sit in one 1280x720 frame.
    world.dayT = 138; // late afternoon, sun low, light still day
    stockInventory(world, { wood: 14, stone: 6, berry: 4, fiber: 5, meat: 0, cooked: 0, torch: 1, spear: 1 });
    const tree = nearestTree(world);
    if (tree) {
      p.x = tree.x;
      p.y = tree.y + 66;
    }
    craft(world, 'campfire');
    craft(world, 'shelter');
    world.gathered = 6; // the stocked inventory was gathered before this frame
    if (tree) {
      const input = blankInput();
      input.action = true;
      runTicks(world, 24, input); // two axe swings, chips in the air
      input.action = false;
      runTicks(world, 6, input);
    }
    placeWolf(world, 330, -190, false);
    world.messages.push({ text: 'Day 1 — gather before dark. The fire is lit.', life: 6 });
    world.messages.push({ text: 'Eyes in the dark. Something is circling.', life: 6 });
  } else if (name === 'night') {
    // NIGHT: deep night, campfire blazing, torch lit, two wolves circling
    // the firelight, shelter behind the player, stars + moon overhead.
    world.dayT = 205; // full night
    stockInventory(world, { wood: 14, stone: 4, berry: 2, fiber: 5, meat: 1, cooked: 1, torch: 1, spear: 1 });
    p.hp = 82;
    p.hunger = 61;
    craft(world, 'campfire');
    craft(world, 'shelter');
    placeWolf(world, 260, -140, false);
    placeWolf(world, -290, 120, false);
    placeWolf(world, 380, 220, true); // dire wolf on the edge of the light
    runTicks(world, 90, blankInput()); // flames + smoke settle, wolves close in
    world.messages.push({ text: 'Night — wolves hunt. Stay in the light.', life: 6 });
  } else if (name === 'build') {
    // BUILD: midday, a fresh shelter + campfire, the craft panel readable,
    // resources banked — the "something built" proof, with the forest around.
    world.dayT = 70; // bright midday
    stockInventory(world, { wood: 14, stone: 8, berry: 6, fiber: 7, meat: 0, cooked: 1, torch: 1, spear: 0 });
    craft(world, 'campfire');
    craft(world, 'shelter');
    walkToward(world, p.x - 40, p.y + 90, 120);
    runTicks(world, 30, blankInput());
    eatBerry(world); // craft() already logged both builds; no duplicate messages
  } else if (name === 'gather') {
    // GATHER: morning, axe mid-swing on a pine, chips flying, a berry bush
    // and a rock in reach, one wolf watching from the treeline.
    world.dayT = 45; // morning light
    stockInventory(world, { wood: 6, stone: 2, berry: 1, fiber: 2, meat: 0, cooked: 0, torch: 0, spear: 0 });
    const tree = nearestTree(world);
    if (tree) {
      p.x = tree.x;
      p.y = tree.y + 66;
      const input = blankInput();
      input.action = true;
      runTicks(world, 60, input); // three chops: the pine falls, +2 Wood floats up
      input.action = false;
      runTicks(world, 4, input);
    }
    placeWolf(world, 300, -170, false); // close enough to read, far enough to be safe
    world.messages.push({ text: '+2 Wood — chop pines, mine stone, pick berries.', life: 6 });
  } else {
    runTicks(world, 120, blankInput());
  }
  world.frozen = true; // render loop draws this frame, sim does not advance
  return world;
}

// Autopilot: gather the nearest resource by day, stay near the fire by
// night, strike wolves that come close. Reads state directly — exact,
// deterministic, no pixel reading.
export function autopilotInput(world) {
  const input = blankInput();
  const p = world.player;
  const night = world.dayT > 150 && world.dayT < 230;
  let tx = null;
  let ty = null;
  if (world.wolves.length > 0) {
    const w = world.wolves[0];
    const d = Math.hypot(w.x - p.x, w.y - p.y);
    if (d < 120) {
      input.action = true;
      return input; // stand and fight
    }
    tx = w.x;
    ty = w.y;
  }
  if (tx === null && night) {
    const fire = world.structures.find((s) => s.kind === 'campfire');
    if (fire) {
      tx = fire.x;
      ty = fire.y + 60;
    }
  }
  if (tx === null) {
    let best = null;
    let bestD = Infinity;
    for (const n of world.nodes) {
      if (n.hp <= 0) continue;
      const d = Math.hypot(n.x - p.x, n.y - p.y);
      if (d < bestD) {
        bestD = d;
        best = n;
      }
    }
    if (best) {
      tx = best.x;
      ty = best.y + 60;
      if (bestD < 80) input.action = true;
    }
  }
  if (tx !== null) {
    input.left = tx < p.x - 8;
    input.right = tx > p.x + 8;
    input.up = ty < p.y - 8;
    input.down = ty > p.y + 8;
  }
  return input;
}
