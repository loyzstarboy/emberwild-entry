// Seeded RNG (mulberry32, public domain) — the only randomness in the sim.
// Never Math.random() in game logic: same seed + same inputs = same world,
// same frame, same screenshot.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Integer in [min, max] from a seeded rng. */
export function randInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

/** Float in [min, max) from a seeded rng. */
export function randRange(rng, min, max) {
  return min + rng() * (max - min);
}

/** Pick one element from an array with a seeded rng. */
export function randPick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}
