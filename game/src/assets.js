// EMBERWILD image assets — detailed painterly art generated for this entry
// (Muse media-generation image; prompts recorded in README), chroma-keyed
// + cropped + downscaled by preprocess.py. Loaded as local files under
// game/assets/ (zero network). If an image fails to load, the renderer
// falls back to the code-drawn version of that element, so the game never
// breaks on a missing asset.
//
// Manifest values (aspect + anchorX) come from preprocess.py output:
//   ash 438x1024 aspect 0.428 anchorX 0.449 | behemoth 1024x683 aspect 1.499
//   wolf 1024x504 aspect 2.032 | flame 358x768 aspect 0.466
//   tree 763x768 aspect 0.993 anchorX 0.746 (trunk base, diagonal trunk)
//   campfire 768x692 aspect 1.110 | shelter 768x561 aspect 1.369
//   ground 1024x1024 seamless mirror tile, 1 tile = 1024 world units.

const DEFS = {
  // v6 — realistic forest-floor patch (main agent's v6 ground image:
  // rich loam, moss, leaves, pebbles, roots, dappled light), pre-faded
  // to transparent at the rim so it melts into the tiled ground. Drawn
  // once over the clearing, so the ground under Ash is real terrain.
  // v6 — settlement sprites (lived-in camp: hut, beacon, palisade).
  hut:     { src: 'assets/hut.png', aspect: 1.074, anchorX: 0.515 },
  beacon:  { src: 'assets/beacon.png', aspect: 0.496, anchorX: 0.468 },
  palisade:{ src: 'assets/palisade.png', aspect: 1.252, anchorX: 0.507 },
  groundPatch: { src: 'assets/ground-patch.png', aspect: 1.5, anchorX: 0.5 },
  ground:   { src: 'assets/ground.jpg', kind: 'tile' },
  tree:     { src: 'assets/tree.png', aspect: 0.993, anchorX: 0.746 },
  campfire: { src: 'assets/campfire.png', aspect: 1.110, anchorX: 0.473 },
  shelter:  { src: 'assets/shelter.png', aspect: 1.369, anchorX: 0.465 },
  ash:      { src: 'assets/ash.png', aspect: 0.428, anchorX: 0.449 },
  // v8 — Ash combat pose REPLACED (user 02:26 WIB: the v6/v7 sprite's
  // battle-cry face was cut off at the side + not dynamic enough).
  // v8c sprite: full lunge, face large + fully in frame, shouting
  // battle cry, glowing amber eyes, dark brown hood, clear margin on
  // all four sides, clean magenta corners. Manifest: 842x1024,
  // aspect 0.822, anchorX 0.043. The lunge is WIDE (aspect 0.822 vs
  // the old 0.424) — the draw code sizes it by height, so it reads
  // bigger on the cover without touching HERO_SCALE.
  ashFight: { src: 'assets/ash-fight.png', aspect: 0.822, anchorX: 0.043 },
  // v8 — RABBIT (new creature for the snare/trap system): small wild
  // forest rabbit, side view facing right, mid-hop. Manifest:
  // 768x484, aspect 1.587, anchorX 0.229.
  rabbit:   { src: 'assets/rabbit.png', aspect: 1.587, anchorX: 0.229 },
  behemoth: { src: 'assets/behemoth.png', aspect: 1.499, anchorX: 0.335 },
  wolf:     { src: 'assets/wolf.png', aspect: 2.032, anchorX: 0.698 },
  flame:    { src: 'assets/flame.png', aspect: 0.466, anchorX: 0.504 },
  rock:     { src: 'assets/rock.png', aspect: 0.910, anchorX: 0.519 },
  bush:     { src: 'assets/bush.png', aspect: 0.990, anchorX: 0.581 },
};

export const assets = {};
let settled = 0;
const total = Object.keys(DEFS).length;

for (const [name, def] of Object.entries(DEFS)) {
  const img = new Image();
  const rec = { ...def, img, loaded: false, failed: false };
  assets[name] = rec;
  img.onload = () => { rec.loaded = true; settled += 1; };
  img.onerror = () => { rec.failed = true; settled += 1; };
  img.src = def.src;
}

/** True once every asset has either loaded or failed (never hangs). */
export function assetsReady() { return settled >= total; }
/** True when a given asset loaded and can be drawn. */
export function has(name) { return !!assets[name] && assets[name].loaded; }

let groundPattern = null;
/** Tiled ground pattern (cached per context). Null until ground loads. */
export function groundPatternFor(ctx) {
  if (!has('ground')) return null;
  if (!groundPattern) groundPattern = ctx.createPattern(assets.ground.img, 'repeat');
  return groundPattern;
}
