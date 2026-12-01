# SHOTS — EMBERWILD screenshots

All four are real renders of the game's own code in headless Chrome
(1280x720, staged deterministically from the sim via `game/src/shots.js`;
same seed = same frame). Taken with:
`chrome --headless=new --screenshot --window-size=1280,720
--virtual-time-budget=6000 http://localhost:8080/?shot=<name>&seed=<seed>`,
then converted to JPEG (quality 3) — no edits, no compositing.

## Chosen (in repo/screenshots/)
- `1-cover.jpg` — `?shot=cover&seed=21`. WHY: all five judge elements in one
  frame — day world (Afternoon), the forager mid-chop on a pine, health +
  hunger bars at 100/100, a stocked 8-slot hotbar, a campfire AND a shelter
  already built, and a wolf prowling at the firelight's edge. Seed 21 was
  picked over seed 7 for a denser forest (more pines, berry bushes, rocks
  in frame) with the same legible cluster at the center.
- `2-night.jpg` — `?shot=night&seed=7`. WHY: the night half of the game —
  full darkness, stars + moon, campfire blazing with warm glow, torch lit,
  shelter behind the player, two wolves circling the firelight and a DIRE
  WOLF (alpha, purple HP bar) closing in. HP 86 / hunger 61 shows the night
  has already cost something; the shelter is healing the player back.
- `3-build.jpg` — `?shot=build&seed=7`. WHY: the "something built" proof —
  fresh shelter + campfire at midday, the craft panel readable with all four
  recipes and costs, a "+25 hunger" floater from eating a berry, banked
  resources in the hotbar. The build loop, readable at a glance.
- `4-gather.jpg` — `?shot=gather&seed=7`. WHY: the gather loop — a pine
  just felled, "+2 wood" floating up, "Gathered 2" in the score strip, a
  wolf watching from the treeline, berry bush and rock in reach. The
  morning half of the day-night rhythm.

## Rejected variants
- `cover` seed 7: same staging, thinner forest (fewer trees/bushes in
  frame) — kept as fallback, not submitted.
- Title screen (`?seed=7`, no shot): renders fine (EMBERWILD title +
  controls), but the judge's first criterion counts gameplay frames, so no
  title shot is submitted.
