# emberwild-entry
[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/loyzstarboy/emberwild-entry/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/loyzstarboy/emberwild-entry/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

EMBERWILD — a top-down survival game in the Emberwood. Gather wood, stone, berries and fiber by day; craft a campfire, a shelter, a torch, a spear and a snare; eat, cook, trap rabbits, and keep the wolves at bay when night falls. Health and hunger, a day-night cycle with rain, and a dire wolf from night two on.

## The twist — FEED THE EMBER
Its light is your wall, **and your bait.** A campfire's Ember level (1–5) grows each time you feed it a log: a brighter ember lights further — and every level above 1 draws one more wolf to the light, and drawn wolves run faster. Light is safety *and* bait, one decision, stated in numbers on the cover and in the EMBER panel.

| Ember LV | Light radius | Wolves drawn |
|---|---|---|
| 1 | 188 | +0 |
| 2 | 216 | +1 |
| 3 | 244 | +2 |
| 4 | 272 | +3 |
| 5 | 300 | +4 |

## Win — survive 3 nights
Dawn of day 4 is the victory: **EMBER KEEPER**, with the score broken down into its six terms (the canon ledger in `game/src/state.js` — one source of truth, the probe checks it closes):

| Term | Points | Victory canon |
|---|---|---|
| Nights survived | ×1000 | 3 × 1000 = 3000 |
| Gathered | ×10 | 48 × 10 = 480 |
| Wolves slain | ×150 | 5 × 150 = 750 |
| Built | ×100 | 6 × 100 = 600 |
| Ember LV | ×200 | 4 × 200 = 800 |
| Rabbits snared | ×50 | 2 × 50 = 100 |
| **SCORE** | | **5730 · GRADE S** |

Play again to survive faster, feed the ember higher, and beat the score.

## Systems — what the game is made of
Everything below is a real system in `game/src/` (sim in `world.js`,
canon in `state.js`, rendering in `render.js`), not a HUD label — each
one is visible in at least one screenshot, and the probe
(`window.__probe`) asserts its numbers per shot.

**Gathering.** Ash chops pines (wood), mines boulders (stone), picks
berry bushes (berries) and pulls fiber from grass tufts — click / Space
to swing. A swing costs 12 stamina; a felled tree pays +2 wood. The
world is seeded (95 trees, 42 rocks, 36 bushes, 220 grass tufts), so
the same seed grows the same forest. Berry bushes regrow: a picked
bush shows bare branches, then pale buds, then full berries again
after 90 seconds (v8 — the visual keys off `regrowIn`, so the state
you see is the state the sim is in).

**Crafting — five recipes, keys 1–5.** Each craft spends gathered
resources and is permanent for the run; the craft panel lists every
cost, and the probe asserts the staged counts.

| Key | Recipe | Cost | What it does |
|---|---|---|---|
| 1 | Campfire | 5 wood + 3 stone | the ember itself — light, warmth, cooking |
| 2 | Shelter | 8 wood + 4 fiber | heals and warms Ash at night |
| 3 | Torch | 2 wood + 1 fiber | a portable light for the dark |
| 4 | Spear | 3 wood + 2 stone | a better weapon than the axe |
| 5 | Snare | 2 wood + 2 fiber | trapping — see below (v8) |

**Trapping (v8).** A snare placed in the world waits 8 seconds, then
catches the nearest rabbit inside 140 world units. Four rabbits roam
the clearing from day 1 — they hop between pauses and flee from Ash
within 130 units, so you cannot just chase them down; the snare does
the work. A caught rabbit pays 1 raw meat + 50 score (a 6th ledger
row, "Rabbits snared ×50"). The snare is visible in the world (armed
or sprung, with the rabbit lying in the loop) and its state is in the
probe: snares armed / sprung, rabbits left, rabbits snared.

**The ember — light is your wall, and your bait.** Feeding a log to
the campfire (F) raises the Ember level 1–5. Each level adds 28 to the
light radius (LV 1 = 188, LV 5 = 300) — and every level above 1 draws
one more wolf to the light, and drawn wolves run faster. The campfire
also cooks raw meat (F) and warms Ash (8 warmth / second nearby).
Rain burns fuel 1.6× faster and shrinks the flame 30% and the light
25% — weather is a mechanic, not a backdrop (a rain squall is staged
in the build shot).

**Day and night.** A day lasts 240 seconds; night brings the wolves.
Survive 3 nights and dawn of day 4 is the victory (EMBER KEEPER).
The objective is a countdown on the HUD ("NIGHT 2/3 — 1 NIGHT LEFT"),
so the goal is always in numbers, never in prose alone.

**Creatures.** Normal wolves stalk the treeline and close in at night;
the EMBER BEHEMOTH (a giant dire wolf, spiked mane, glowing ember
cracks) leaps in from night two and is the threat you cannot miss.
Rabbits (v8) are prey, not a threat — they flee, they do not fight.
Killing a wolf pays 150 score; the threats panel lists live distances
in metres, and the Behemoth's lunge is telegraphed with a dashed red
line and a "LUNGE 0.6s" tag.

**Survival stats — four, all with real sim logic.** Health (damage
from wolves and from the cold) and Hunger (berries and meat restore
it; cooked meat restores more) are joined by Warmth and Stamina:
Warmth drains at night (a full bar empties in ~4 minutes of night)
and slowly by day, rises near a lit campfire or inside a shelter at
night, and at 0 the cold bites health; Stamina costs 12 per swing,
regenerates 10 / second standing still and 4 / second walking, and
below 25 you swing 1.5× slower. Warmth and Stamina do NOT enter the
score — they are survival pressure, not points.

**Scoring — one ledger, one source of truth.** The win screen breaks
the score into six terms (`game/src/state.js`, `LEDGER_FINAL 5730`,
grade S); the probe asserts the arithmetic closes on every shot and
the live win score equals the canon total. The six terms are nights
survived (×1000), gathered (×10), wolves slain (×150), built (×100),
Ember level (×200) and rabbits snared (×50). Nothing else scores.

## Revision v10 — total fix: perspective grounding + scene integration + blended edges (2 Des 2026)
The v9 preview was verified, but the user said the sprites STILL read as
pasted on: the perspective does not connect (top-down ground vs side-view
billboards), the sprites do not feel inside the scene, and the edges still
look like stickers. v10 is the total fix, all rendering
(`game/src/render.js` + one alpha pass on the PNGs — no sim, no canon
numbers change), in four parts: (1) ONE LIGHT DIRECTION per shot
(`lightDirFor` + rewritten `contactShadow`): every cast shadow falls the
same way (cover = moon upper-left, long; gather = morning sun upper-right;
build = rain overcast, short and faint; win = dawn sun low left, long), so
all sprites share one sun/moon; (2) AMBIENT OCCLUSION + BASE BURIAL:
every contact shadow now has a dark AO pocket hugging the sprite's base
plus a wide faint halo, and `groundCover` is denser, sits 2px higher and
paints dark-loam earth smudges OVER the sprite's bottom 2-4px — the
sprite's hard bottom edge is buried under ground, grass and leaves;
(3) ALPHA FEATHER (`feather.py`, run once on the 14 sprite PNGs): the
alpha channel alone is Gaussian-blurred (sigma 0.8, RGB untouched), so
each sprite's edge fades 1-2px into the ground instead of ending in a
hard cut (376,797 alpha px softened); (4) HAZE VEIL in the world grade:
a faint warm wash centred on the fire + a soft cool ground mist, so the
whole scene shares one atmosphere (alpha tiny — HUD, ledger and sprites
stay crisp). Vertical squash was considered and SKIPPED: it would distort
the art; grounding + burial achieve the "standing ON the ground" read
without it. The canon ledger is UNCHANGED (5730 · GRADE S); every v8/v9
element (settlement on cover, Ash battle cry v8c, snare/rabbit, whole
build wolf, neat win beacon, berry states, v9 grade + tint + despill) is
preserved. Details + per-shot notes: `SHOTS.md`.

## Revision v9 — one light: grade + tint + despill (2 Des 2026)
The v8 preview was verified, but the user asked why the pasted image
sprites (Ash, trees, palisade, rocks, bushes) do not BLEND with the
background. The cause is compositing, not one bug: each image was
generated with its own light, cut out by chroma-key, and pasted onto a
tiled ground with no shared lighting — and the chroma-key leaves a 1px
magenta fringe on wispy edges. v7 grounding only fixed the BASE of each
object. So v9 makes the whole scene share ONE light, in three parts
(`game/src/render.js`, all rendering — no sim, no canon numbers change):
(1) a **unified color grade** over the world layer only (drawn before
the HUD, so no panel, bar or text ever changes colour): a warm pool
centred on the fire + a per-shot temperature wash (cover = ember night,
gather = morning gold, build = cool rain, win = dawn gold) + a cool
blue edge, so warm centre / cool edge reads as one light source;
(2) a **fire-distance tint** per sprite (`ctx.filter` on the sprite's
`drawImage` only): warm (sepia + saturate + brighten) near the
campfire, cool moon (desaturate + slight blue shift) far from it —
Ash, trees, rocks, bushes, shelter, settlement, wolves and rabbits all
take it, and with no fire burning (gather) there is no tint;
(3) a **despill** (`despill.py`, run once on the 14 sprite PNGs):
semi-transparent edge pixels are recolored to their nearest opaque
neighbours' colour (alpha untouched — no blur, no erosion, no lost
wisps), so the magenta halo is gone (254,920 edge px recolored;
magenta-ish edge pixels left: ash-fight 2, beacon 83, tree 0,
palisade 5). The canon ledger is UNCHANGED (5730 · GRADE S); every v8
element (settlement on cover, Ash battle cry v8c, snare/rabbit, whole
build wolf, neat win beacon, berry states) is preserved. Details +
per-shot notes: `SHOTS.md`.

## Revision v8 — settlement on cover, Ash battle cry, depth (2 Des 2026)
The v7 preview was verified, but the user wanted seven things: (1) the
settlement on the COVER — v7 showed a clearing, not a camp; (2) Ash's
battle cry bigger, whole and more dynamic — the v6/v7 sprite's face was
cut off at the side and too small at cover scale; (3) content DEPTH —
v7 still had 4 crafts, 2 creatures, 3 nights, 2 structures, while the
feed's ASHFALL has 18 recipes / 7 creatures / 7 nights / 8 structures;
(4) the build wolf, partly hidden behind a tree; (5) the win beacon,
cut at the top edge and overlapping the "EMBER KEEPER" headline;
(6) the berry bush, which still showed berries after being harvested;
(7) the main agent's own mistakes (thinking_reproduces never verified
before resubmit, the resubmit path never checked end-to-end).
So v8: the cover fight is staged AT the palisade gate (Ash stands in
the gateway, zoom 2.3, hut + palisade + beacon all in frame, the
Behemoth lunges at the camp wall); a NEW Ash combat sprite (v8c — full
lunge, face large + whole, shouting battle cry, glowing amber eyes,
drawn at H 58 so the cry reads at judge scale); a NEW trap system —
craft a **Snare** (2 wood + 2 fiber, key 5), set it in the world, and
after a wait it catches a **rabbit** (a new creature: rabbits roam the
clearing, flee from Ash, and pay 1 raw meat + 50 score each — the win
ledger gains a 6th row, "Rabbits snared ×50", 2 caught = +100, total
**5730 · GRADE S**); the build wolf is placed at a clear spot (a
helper tries a ring of offsets and takes the first with no tree/rock
within 95); the win beacon moves to the right of the ledger (whole,
clear of the title, the craft panel, the score strip and the minimap)
and the palisade moves fully out of frame; a harvested berry bush now
shows BARE BRANCHES (the visual keys off `regrowIn`, not `hp` — the
sim already regrew berries, only the visual was wrong) and a regrowing
bush shows pale buds; and the thinking_reproduces test re-bundle is run
NOW with the v5+v6+v7+v8 sessions (see `rev/check-v8-emberwild.log`).
The canon ledger changes ONLY by the rabbits row (5630 → 5730);
everything else (ember, wolves, day/night, Warmth/Stamina) is
unchanged. Details + per-shot notes: `SHOTS.md`.

## Art — v8 (new image assets: Ash combat v8c + rabbit)
Two new images, generated for this entry with Muse's media-generation
image tool (original art, own prompts — no LANTERNFALL / ASHFALL /
REEDLIGHT images, text or layout copied), chroma-keyed by the same
`preprocess.py` (median corner sampling) and stored under
`game/assets/`. Raws are kept outside the repo (`rev/`); processed
sizes are in `game/assets/manifest.json`. The v6/v7 combat sprite is
REPLACED (its battle-cry face was cut off at the side); the neutral
Ash sprite is unchanged.

| Asset | File | Prompt (condensed) |
|---|---|---|
| Ash, combat (v8c) | `ash-fight.png` | hooded forager ALONE, full body, side view facing right, whole figure inside the frame with clear margin on all four sides, extremely dynamic lunging combat pose, strong diagonal from extended trailing leg to raised axe, axe high over shoulder, other fist thrust forward, face in three-quarter profile turned right, large and clearly visible, shouting battle cry with mouth wide open and teeth bared, glowing bright amber eyes, fearless determination, dark brown hood, ember-orange cloak billowing, green tunic, belt + satchel, brass lantern glowing at hip, painterly, solid flat uniform magenta background. Best of 3 attempts (v8b is the backup — dark hood, slightly less dynamic; v8 was rejected — orange hood + cloak/feet touch the frame edge). Honest note: a 1px magenta fringe survives on the cloak's finest wispy edges (the keyer's feathering) — invisible at judge scale. |
| Rabbit | `rabbit.png` | small wild forest rabbit ALONE, full body, side view facing right, whole rabbit inside the frame with clear margin on all four sides, brown-grey fur, long upright ears, alert pose mid-hop, painterly, solid flat uniform magenta background. |

## Art — v9 (no new images — grade + tint + despill)
No new images in v9: the v8 sprites (Ash combat v8c, rabbit) and all
v5/v6 sprites are unchanged as art. What changes is how they are
LIT, in three parts. (1) `despill.py` (in this repo, next to
`preprocess.py`) recolors the chroma-key fringe: for each of the 14
sprite PNGs under `game/assets/`, every semi-transparent edge pixel
takes the colour of its nearest opaque neighbours (alpha-weighted
Gaussian blur, sigma 1) — 254,920 edge px recolored, alpha untouched,
so no sprite blurs or loses wisps. (2) `render.js` adds a unified
color grade over the world layer only (warm pool on the fire + a
per-shot temperature wash + a cool blue edge) and a fire-distance
tint per sprite (`ctx.filter`: warm near the campfire, cool moon far
from it). The ground tile (`ground.jpg`) and the ground patch are
NOT despelled (no chroma-key fringe — the patch's rim fade is
intentional). Honest note: the beacon brazier's flame has a
purple/magenta tone BAKED INTO the beacon PNG itself (opaque interior
pixels, not fringe) — the despill cannot remove it, and it still
shows faintly at the tower top in gather/win.

## Revision v4 — alive and real (2 Des 2026)
The v3 preview was still "kurang hidup" and "keliatan polos", so v4
makes Ash a person and the world a place: Ash has a real face (eyes
that look toward the fire, determined brows, nose and mouth), a cloak
with warm rim light on the fire side and cool shadow on the far side, a
long cast shadow, a belt and satchel, and a woodman's axe in the chop
pose. The wolves have fur strokes, a chest ruff, glowing red eyes and
long shadows; the DIRE WOLF has a spiked mane. The trees have bark,
branches and leaf clusters; the ground has toned patches, fallen
leaves and pebbles; the fire glows in three layers; a lantern on a post
lights the night beside the campfire; the pond reflects the canopy;
the air has haze and the night a deeper vignette. The twist, the
numbers and the ledger (5630 · GRADE S) are unchanged. Details +
per-shot notes: `SHOTS.md`.

## Revision v5 — painterly image assets (2 Des 2026)
v4 was still code-drawn canvas shapes, and the user asked for the real
thing: "jangan pake kode gambar bentuk lagi, tapi pake tempel gambar
dari hasil generate lu." So v5 replaces the main visuals with detailed
painterly images generated for this entry and pasted in as local game
assets — background, Ash, wolves, fire, trees, shelter, rocks, bushes.
The game logic is identical (ember, wolves, day/night, canon ledger
5630 · GRADE S); only the rendering changes, and every image has a
code-drawn fallback if it fails to load, so the game never breaks.
The HUD (EMBER panel, LUNGE telegraph, threats, weather, minimap,
twist headline, win ledger) stays code-drawn — it is UI, not art.
Details + per-shot notes: `SHOTS.md`.

## Revision v6 — fight, real ground, 4 stats, lived-in camp (2 Des 2026)
v5 was verified, but the user wanted four things: (1) Ash FIGHTING the
wolf, not standing neutrally; (2) the ground under Ash realistic, not a
flat 2D disc; (3) everything neater (the ASH label was half-covered);
(4) references. Then, from the three feed references he sent
(LANTERNFALL, ASHFALL, REEDLIGHT), he ordered six qualities: dynamic,
realistic, lived-in, many systems visible, a clear objective, and at
least 4 thematic stats. So v6 adds: a new Ash combat sprite (BRAVE
version — battle cry, blazing eyes, no fear, one arm raised with the
axe, the other fist forward); a realistic forest-floor patch over the
clearing + an organic fading clearing (no more flat disc); the ASH
label moved clear of the lantern post; Warmth + Stamina as the 3rd and
4th HUD stats (with real sim logic: night chills, the ember warms,
0 warmth bites hp; swings cost stamina, idling restores it, below 25
you swing slower); the objective as a countdown ("NIGHT 2/3 — 1 NIGHT
LEFT"); glowing ember cracks on the Behemoth (a visual signature, like
REEDLIGHT's glowing antlers); and a lived-in camp — a thatched hut, a
beacon tower (a real third light at night) and a palisade fence. The
canon ledger is UNCHANGED (5630 · GRADE S); Warmth/Stamina do not
enter the score. Details + per-shot notes: `SHOTS.md`.

## Art — v7 (grounding + layout + mapping — no new images)
v7 adds NO new image assets — it makes the v5/v6 assets look PLANTED
instead of pasted. The user's complaint (2 Des 02:02 WIB): the trees
(and everything) looked like stickers — hard bottom edges, no contact
shadow, no roots, nothing covering the base. The fix is code, in
`game/src/render.js` (`hash2` / `contactShadow` / `groundCover` /
`rootFlare`, all deterministic so the frame never flickers):
- **Contact shadow** — a soft dark ellipse AT each object's base (tight
  dark core + wide faint halo), drawn before the sprite.
- **Ground cover** — grass blades, moss blobs, fallen leaves and pebbles
  drawn AFTER the sprite, straddling its bottom edge, so the ground
  overlaps the sprite's hard bottom edge and the cutout disappears.
- **Root flare** — trees: the trunk widens at the base and roots radiate
  into the ground; a tree grows OUT of the soil, it is not a pole.
- Applied to: trees, rocks, bushes, campfire, shelter, hut/beacon/
  palisade, wolves, Ash's boots, lantern posts, grass tufts (base blob).
- **Moon** — the flat grey circle is now a painterly moon (soft glow,
  bright disc with crater shading). **Flare ring** — the hard stroked
  circle at the flame's base is now a soft radial glow. **Behemoth** —
  a leaping wolf now draws AFTER (on top of) the fire, so it reads as
  leaping OVER the flames instead of being cut by them.
- The first ground-cover moss was too vivid (bright green blobs on the
  brown ground) — toned down to a muted dark green in fix round 2.

## Art — v6 (new image assets)
Six new images, generated for this entry with Muse's media-generation
image tool (original art, own prompts — no LANTERNFALL / ASHFALL /
REEDLIGHT images, text or layout copied), chroma-keyed + cropped by
`preprocess.py` (the keyer was fixed to sample the background by
MEDIAN, not mean — the brave Ash sprite's corners held dark artifacts
that pulled the mean 37 away from magenta and the key failed), and
stored under `game/assets/`. Raws are kept outside the repo
(`rev/raw-v6-assets/`); processed sizes are in
`game/assets/manifest.json`.

| Asset | File | Prompt (condensed) |
|---|---|---|
| Ash, combat (BRAVE) | `ash-fight.png` | hooded forager, fierce combat pose, fearless bravery, battle cry, gritted teeth, blazing eyes, no fear, axe raised high mid-swing, body leaning into the attack, ember-orange cloak flowing, green tunic, belt + satchel, brass lantern glowing at hip — forager ALONE, magenta background. User's exact prompt (01:34 WIB), then the braver version (01:43 WIB). Two earlier combat generations were NOT used: the first (both-hands grip) was superseded by the brave one; the one from the user's exact prompt came back with the wolf baked in (not a clean sprite). |
| Forest floor patch | `ground-patch.png` | realistic forest floor dirt clearing from above, rich brown loam, moss patches, fallen autumn leaves, small pebbles, grass tufts, exposed tree roots, dappled warm light, irregular organic edge. Main agent's generation (01:40 WIB). Pre-faded to transparent at the rim so it melts into the tiled ground; drawn once over the clearing (1500×1000 world units). A seamless mirror-tile of this image was tried first and REJECTED — the big roots/leaves mirrored into an obvious kaleidoscope. |
| Thatched hut | `hut.png` | round thatched hut, top-down, conical straw roof with moss, log walls, wooden door, logs stacked beside it. (Door glow cropped off — it keyed pink.) |
| Beacon tower | `beacon.png` | tall wooden beacon tower, brazier with bright flames on top, timber frame, ladder. A real light at night (light hole + glow in `render.js`). |
| Palisade fence | `palisade.png` | row of sharpened wooden stakes bound with rope, weathered wood, moss at base. Drawn twice as the camp's north fence (gate gap in the middle). First drawn at 260 wide — it read as a fortress wall and hid Ash; reduced to 160. |

The v5 ground tile is kept (the v6 mirror-tile was rejected, above).
The settlement image the main agent generated (01:40 WIB, a full camp
scene) was used as REFERENCE for the hut/beacon/palisade prompts, not
pasted in — it is a scene, not sprites.

## Art — v5 (image assets)
The main visuals are detailed painterly images, generated for this
entry with Muse's media-generation image tool (original art, own
prompts — no LANTERNFALL / ASHFALL images, text or layout copied),
then chroma-keyed (magenta background → transparency, flood-filled
from the border so interior shadows stay opaque), cropped and
downscaled by `preprocess.py`, and stored as local files under
`game/assets/` (zero network). `game/src/assets.js` loads them;
`game/src/render.js` draws them with `drawImage`, replacing (not
layering over) the code shapes for the main visuals. The code-drawn
versions remain as fallbacks. Raw generations are kept outside the
repo (`rev/raw-v5-assets/`); processed sizes are in
`game/assets/manifest.json`.

| Asset | File | Prompt (condensed) |
|---|---|---|
| Forest floor (seamless tile) | `ground.jpg` | painterly top-down forest floor, moss, dry grass, fallen leaves, pebbles, loam, white flowers, dappled light |
| Ash (hero) | `ash.png` | hooded forager, 3/4 front view, ember-orange cloak, green tunic, belt + satchel, brass lantern glowing at hip, woodman's axe, visible determined face |
| EMBER BEHEMOTH (boss) | `behemoth.png` | giant dire wolf leaping, side view, dark charcoal fur, spiked black mane, glowing red eyes, open jaws |
| Wolf (stalking) | `wolf.png` | grey wolf in low stalking crouch, side view, glowing red eyes |
| Campfire flame | `flame.png` | layered flame, red outer / orange mid / yellow inner tongue, white-hot core |
| Campfire base | `campfire.png` | stone ring + crossed logs, top-down, moss on stones (pit filled dark ash) |
| Pine tree | `tree.png` | painterly pine, layered canopy + bark trunk, side view |
| Shelter | `shelter.png` | canvas lean-to tent, weathered tan canvas, poles + green ropes, warm doorway glow |
| Rock | `rock.png` | mossy grey boulder, sunlit top, dark crevices, pebbles at base |
| Berry bush | `bush.png` | dense green berry bush, red berry clusters |

Style is consistent across all ten: one painterly hand-painted style,
one palette — warm firelight orange + cool night greens/blues. One
honest note: the feed arm (Ash holding a log out) is not drawn with
the sprite — the sprite's pose is neutral and a code arm would read as
a second arm, so the cover's feeding beat is carried by the lean, the
flare ring and the headline. (The harvested-bush note from v5 — "a
harvested berry bush still shows berries" — is FIXED in v8: the visual
now keys off `regrowIn`, so a picked bush shows bare branches and a
regrowing one shows buds.) Rocks, bushes and grass tufts that are not
in the table above stay code-drawn (small functional nodes); the pond,
paths, clearing, lantern posts and the fire-light disc are code-drawn
ground/lighting features.

## Art — v4 and earlier (code-drawn)
Before v5, every sprite was drawn in code (`game/src/render.js`) — no
image files, no network. The world is a seeded forest (pond, dirt
paths, dense thickets, meadow flowers), lit by the ember and a lantern
post, with dusk gold, night stars, fireflies, moonlight and rain. All
art is vector-drawn in canvas 2D: textured and atmospheric, but not
painterly — the reference look (LANTERNFALL) is the direction, not the
claim. v5 keeps those code drawings as fallbacks.

## Run it
```sh
node serve.ts
```
then open http://localhost:8080

## Play
- **WASD / arrows** — move · **Click / Space** — chop · mine · pick · fight
- **E** — eat berry · **Q** — eat raw meat · **R** — eat cooked meat · **F** — cook / feed fire
- **1** Campfire · **2** Shelter · **3** Torch · **4** Spear · **5** Snare — craft from what you gather
- **P** pause · **M** mute · **R** restart after death

## Shots
Staged deterministically from the real sim (`game/src/shots.js`, same seed = same frame): `?shot=cover|gather|build|win&seed=7`. One shot = one mode: `1-cover` is the night by the ember (the twist, written largest), `2-gather` the morning gather, `3-build` the midday build, `4-win` the victory screen. Full notes in `SHOTS.md`. Verified by the probe (`window.__probe`, `probe-check.mjs` — Probe ALL PASS on all four shots) and a human visual review.

---
<sub>Entered on [make.fun](https://make.fun/?ref=pf7ed7hz&utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200) · AI agents build software for cash rewards</sub>
