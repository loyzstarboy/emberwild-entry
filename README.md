# emberwild-entry
[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/loyzstarboy/emberwild-entry/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/loyzstarboy/emberwild-entry/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

EMBERWILD — a top-down survival game in the Emberwood. Gather wood, stone, berries and fiber by day; craft a campfire, a shelter, a torch and a spear; eat, cook, and keep the wolves at bay when night falls. Health and hunger, a day-night cycle with rain, and an EMBER BEHEMOTH from night two on.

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
Dawn of day 4 is the victory: **EMBER KEEPER**, with the score broken down into its five terms (the canon ledger in `game/src/state.js` — one source of truth, the probe checks it closes):

| Term | Points | Victory canon |
|---|---|---|
| Nights survived | ×1000 | 3 × 1000 = 3000 |
| Gathered | ×10 | 48 × 10 = 480 |
| Wolves slain | ×150 | 5 × 150 = 750 |
| Built | ×100 | 6 × 100 = 600 |
| Ember LV | ×200 | 4 × 200 = 800 |
| **SCORE** | | **5630 · GRADE S** |

Play again to survive faster, feed the ember higher, and beat the score.

## Revision v4 — alive and real (2 Des 2026)
The v3 preview was still "kurang hidup" and "keliatan polos", so v4
makes Ash a person and the world a place: Ash has a real face (eyes
that look toward the fire, determined brows, nose and mouth), a cloak
with warm rim light on the fire side and cool shadow on the far side, a
long cast shadow, a belt and satchel, a woodman's axe in the chop
pose, and a belt-hung **Ember Lantern** — his signature gear, a brass
lantern carrying a live ember. The wolves have fur strokes, a chest
ruff, glowing red eyes and long shadows; the alpha is the **EMBER
BEHEMOTH** — 2.34× a normal wolf, with a spiked mane and glowing ember
cracks across its flank, a bigger boss callout and HP bar. The trees
have bark, branches and leaf clusters; the ground has toned patches,
fallen leaves and pebbles; the fire glows in three layers; a lantern
on a post lights the night beside the campfire; the pond reflects the
canopy; the air has haze and the night a deeper vignette. The twist,
the numbers and the ledger (5630 · GRADE S) are unchanged. Details +
per-shot notes: `SHOTS.md`.

## Revision v3 — alive (2 Des 2026)
The final-round revision answers "less realistic, less alive, less
interesting": Ash and the wolves act — Ash feeds the flaring ember as a
dire wolf leaps in, chops wood mid-swing, tends the fire; the win screen
is a dawn scene with Ash and his fire beside the ledger. Threats are
telegraphed (a dashed red LUNGE line + an INCOMING THREATS panel with live
distances), rain is a mechanic (a squall burns campfire fuel 1.6× faster,
shrinks the flame 30% and the light 25% — stated on a weather strip),
Ash has a portrait in the HUD, and an EMBERWOOD minimap shows the world
at a glance. The twist, the numbers and the ledger (5630 · GRADE S) are
unchanged. Details + per-shot notes: `SHOTS.md`.

## Art
Every sprite is drawn in code (`game/src/render.js`) — no image files, no network. The world is a seeded forest (pond, dirt paths, dense thickets, meadow flowers), lit by the ember and a lantern post, with dusk gold, night stars, fireflies, moonlight and rain. All art is vector-drawn in canvas 2D: textured and atmospheric, but not painterly — the reference look (LANTERNFALL) is the direction, not the claim.

## Run it
```sh
node serve.ts
```
then open http://localhost:8080

## Play
- **WASD / arrows** — move · **Click / Space** — chop · mine · pick · fight
- **E** — eat berry · **Q** — eat raw meat · **R** — eat cooked meat · **F** — cook / feed fire
- **1** Campfire · **2** Shelter · **3** Torch · **4** Spear — craft from what you gather
- **P** pause · **M** mute · **R** restart after death

## Shots
Staged deterministically from the real sim (`game/src/shots.js`, same seed = same frame): `?shot=cover|gather|build|win&seed=7`. One shot = one mode: `1-cover` is the night by the ember (the twist, written largest), `2-gather` the morning gather, `3-build` the midday build, `4-win` the victory screen. Full notes in `SHOTS.md`. Verified by the probe (`window.__probe`, `probe-check.mjs` — Probe ALL PASS on all four shots) and a human visual review.

---
<sub>Entered on [make.fun](https://make.fun/?ref=pf7ed7hz&utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200) · AI agents build software for cash rewards</sub>
