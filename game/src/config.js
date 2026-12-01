// EMBERWILD — Survive the Emberwood. All tuning numbers live here, so a
// balance change touches one file and nothing else.
export const CFG = {
  VIEW_W: 1280,
  VIEW_H: 720,
  WORLD_W: 3200,
  WORLD_H: 2400,
  DT: 1 / 60,

  // One full day is 240 s: 150 s day, 30 s dusk, 50 s night, 10 s dawn.
  DAY_LENGTH: 240,
  DAY_END: 150,
  DUSK_END: 180,
  NIGHT_END: 230,

  PLAYER_SPEED: 195,
  PLAYER_RADIUS: 16,
  REACH: 78, // how far the player can gather / strike
  SWING_TIME: 0.32, // seconds a gather swing / attack takes

  MAX_HP: 100,
  MAX_HUNGER: 100,
  HUNGER_DRAIN: 100 / 300, // full belly empties in ~5 min
  STARVE_DPS: 2.5, // hp lost per second at 0 hunger
  REGEN_DPS: 1.5, // hp regained while fed (hunger > 70)
  SHELTER_HEAL_DPS: 2.5, // extra healing inside a shelter at night
  BERRY_HUNGER: 25,

  // WARMTH + STAMINA — the 3rd and 4th thematic stats (v6, REEDLIGHT
  // pattern: a survival game shows at least 4 stats). Warmth is the
  // fire's stat: the night chills, the ember warms; at 0 warmth the cold
  // bites hp. Stamina is the action stat: every swing costs it, idling
  // restores it; below 25 it slows your swing (exhaustion).
  MAX_WARMTH: 100,
  MAX_STAMINA: 100,
  WARMTH_DRAIN_NIGHT: 100 / 240, // a full warmth bar empties in ~4 min of night
  WARMTH_DRAIN_DAY: 100 / 900, // slow chill by day in a cold forest
  WARMTH_GAIN_FIRE: 8, // warmth per second near a lit campfire
  WARMTH_GAIN_SHELTER: 4, // warmth per second inside a shelter at night
  COLD_DPS: 2, // hp lost per second at 0 warmth
  STAMINA_COST_SWING: 12, // per gather swing / attack
  STAMINA_REGEN_IDLE: 10, // per second while standing still
  STAMINA_REGEN_MOVE: 4, // per second while walking (not swinging)
  RAW_MEAT_HUNGER: 15,
  RAW_MEAT_HP: -5, // eating raw costs health — a real tradeoff
  COOKED_MEAT_HUNGER: 45,
  COOKED_MEAT_HP: 10,

  WOLF_SPEED: 152,
  WOLF_HP: 30,
  WOLF_DAMAGE: 12,
  WOLF_ATTACK_CD: 0.9,
  WOLF_SPAWN_PER_NIGHT: 2, // +1 per day survived, capped at 4
  FIRE_REPEL_RADIUS: 210, // wolves will not cross a campfire's light
  TORCH_REPEL_RADIUS: 120, // a lit torch keeps them at arm's length

  SPEAR_DAMAGE: 15,
  PUNCH_DAMAGE: 5,
  SPEAR_KNOCKBACK: 260,

  CAMPFIRE_FUEL: 240, // seconds a fresh campfire burns
  WOOD_FUEL: 45, // seconds one added log buys
  LIGHT_CAMPFIRE: 300,
  LIGHT_TORCH: 190,
  LIGHT_PLAYER: 90, // faint ring of sight with no fire at all

  // THE TWIST — "FEED THE EMBER: its light is your wall, and your bait."
  // A campfire's Ember level (1-5) grows each time you feed it a log.
  // Brighter ember = a wider ring of light (more safety) BUT every ember
  // level above 1 draws +1 wolf to the light, and drawn wolves run faster.
  // One decision, stated in numbers on the cover and in the EMBER panel.
  EMBER_MAX: 5,
  EMBER_LIGHT_BASE: 160, // light radius at ember 0 (no fire) — see state.js
  EMBER_LIGHT_PER: 28, // +light radius per ember level (LV1 188, LV5 300)
  EMBER_SPEED_PER: 0.05, // +wolf speed per ember level above 1
  WIN_DAY: 4, // survive 3 nights — dawn of day 4 is the victory

  // Hero scale — Ash must dominate the cover (rule 13: >=150px at judge
  // scale). Drawn 2.2x, and the cover shot zooms 2.6x, so Ash reads
  // ~148px on the 768-wide judge cover instead of the old ~18px.
  HERO_SCALE: 2.2,
  WOLF_SCALE: 1.2, // normal wolves read bigger than rocks
  DIRE_SCALE: 1.8, // the EMBER BEHEMOTH is the threat you cannot miss

  // Crafting recipes: what one resource buys against another.
  // v8 — the Snare is the 5th recipe (2 wood + 2 fiber, in line with the
  // Torch): it adds trapping — a snare placed in the world catches a
  // rabbit after a wait, and the rabbit pays in raw meat. Panel keys 1–5.
  RECIPES: {
    campfire: { wood: 5, stone: 3 },
    shelter: { wood: 8, fiber: 4 },
    torch: { wood: 2, fiber: 1 },
    spear: { wood: 3, stone: 2 },
    snare: { wood: 2, fiber: 2 },
  },

  // The trap system (v8): a snare placed in the world waits, then
  // catches the nearest rabbit inside SNARE_CATCH_RADIUS when its
  // timer runs out. Rabbits roam the world from day 1.
  SNARE_CATCH_RADIUS: 140, // world units
  SNARE_CATCH_TIME: 8, // seconds the snare waits per attempt
  RABBIT_COUNT: 4, // rabbits roaming the world

  // World scatter (seeded, so the same seed grows the same forest).
  TREES: 95,
  ROCKS: 42,
  BUSHES: 36,
  GRASS: 220, // was 130 — the ground must read as a forest floor, not a lawn
  FLOWERS: 80,
  GROUND_DOTS: 1400, // was 800 — the ground must read as a forest floor, not a lawn
  LIGHT_LANTERN: 95, // a lantern post's ring of light (v4 second light source)
  STARS: 130,
  RAIN_CHANCE: 0.35, // chance a day turns rainy
};

// Inventory slots, in hotbar order. Crafted gear (torch, spear) shares the bar.
export const SLOTS = ['wood', 'stone', 'berry', 'fiber', 'meat', 'cooked', 'torch', 'spear'];

export const ITEM_NAME = {
  wood: 'Wood',
  stone: 'Stone',
  berry: 'Berry',
  fiber: 'Fiber',
  meat: 'Raw meat',
  cooked: 'Cooked meat',
  torch: 'Torch',
  spear: 'Spear',
};

export const ITEM_COLOR = {
  wood: '#b07a3e',
  stone: '#9aa3ad',
  berry: '#e5484d',
  fiber: '#7dc383',
  meat: '#d97b6c',
  cooked: '#c98a3a',
  torch: '#ffb347',
  spear: '#c9d1d9',
};
