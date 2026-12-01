// EMBERWILD canon — ONE source of truth for every number the HUD, the
// victory screen and the probe show (aturan 1). Nothing economic is
// hardcoded anywhere else: the render, the sim and the probe all derive
// their numbers from here. The ledger always closes:
//   sum(ledgerFor(world)) === winScore(world)   (checked by the probe)
// The win canon below is the staged victory shot (day 4, 3 nights survived,
// 48 gathered, 5 wolves slain, 6 built, ember LV 4) — its total is the
// LEDGER_FINAL the win screen and the probe both assert.

// Points per unit of progress. The victory score is a sum of six terms.
export const POINTS = {
  night: 1000, // per night survived
  gather: 10, // per resource gathered
  wolf: 150, // per wolf slain
  build: 100, // per thing crafted
  ember: 200, // per ember level of the brightest campfire
  rabbit: 50, // per rabbit snared (v8 — the trap system pays in meat)
};

// The staged victory canon (shots.js 'win' sets exactly these numbers).
export const WIN_CANON = { day: 4, gathered: 48, wolvesSlain: 5, crafted: 6, ember: 4, rabbits: 2 };

export const LEDGER = [
  { key: 'nights', label: 'Nights survived ×1000', value: (WIN_CANON.day - 1) * POINTS.night }, // 3 × 1000 = 3000
  { key: 'gathered', label: 'Gathered ×10', value: WIN_CANON.gathered * POINTS.gather }, // 48 × 10 = 480
  { key: 'wolves', label: 'Wolves slain ×150', value: WIN_CANON.wolvesSlain * POINTS.wolf }, // 5 × 150 = 750
  { key: 'built', label: 'Built ×100', value: WIN_CANON.crafted * POINTS.build }, // 6 × 100 = 600
  { key: 'ember', label: 'Ember LV ×200', value: WIN_CANON.ember * POINTS.ember }, // 4 × 200 = 800
  { key: 'rabbits', label: 'Rabbits snared ×50', value: WIN_CANON.rabbits * POINTS.rabbit }, // 2 × 50 = 100
];

// 3000 + 480 + 750 + 600 + 800 + 100 = 5730
export const LEDGER_FINAL = 5730;

export function ledgerSum(rows = LEDGER) {
  return rows.reduce((a, r) => a + r.value, 0);
}

export function ledgerOk() {
  return ledgerSum() === LEDGER_FINAL;
}

// The brightest lit campfire's ember level (0 = no fire burning).
export function worldEmber(world) {
  let best = 0;
  for (const s of world.structures) {
    if (s.kind === 'campfire' && s.fuel > 0) best = Math.max(best, s.ember || 1);
  }
  return best;
}

// Light radius of the ember: LV1 188, LV5 300. Light IS the wall.
export function emberLightRadius(ember) {
  return 160 + ember * 28;
}

// Wolves will not cross the ember's light.
export function emberRepelRadius(ember) {
  return emberLightRadius(ember);
}

// Every ember level above 1 draws one more wolf to the light.
export function emberWolvesDrawn(ember) {
  return Math.max(0, ember - 1);
}

// Victory score from the live world state — the same six terms as LEDGER.
export function winScore(world) {
  return (
    (world.day - 1) * POINTS.night +
    world.gathered * POINTS.gather +
    world.wolvesSlain * POINTS.wolf +
    world.crafted * POINTS.build +
    worldEmber(world) * POINTS.ember +
    (world.rabbitsSnared || 0) * POINTS.rabbit
  );
}

// Ledger rows for the live world state (the win screen renders these).
export function ledgerFor(world) {
  return [
    { key: 'nights', label: 'Nights survived ×1000', value: (world.day - 1) * POINTS.night },
    { key: 'gathered', label: 'Gathered ×10', value: world.gathered * POINTS.gather },
    { key: 'wolves', label: 'Wolves slain ×150', value: world.wolvesSlain * POINTS.wolf },
    { key: 'built', label: 'Built ×100', value: world.crafted * POINTS.build },
    { key: 'ember', label: 'Ember LV ×200', value: worldEmber(world) * POINTS.ember },
    { key: 'rabbits', label: 'Rabbits snared ×50', value: (world.rabbitsSnared || 0) * POINTS.rabbit },
  ];
}

export function winGrade(score) {
  if (score >= 5500) return 'S';
  if (score >= 4500) return 'A';
  if (score >= 3500) return 'B';
  return 'C';
}
