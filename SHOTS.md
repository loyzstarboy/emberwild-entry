# SHOTS — EMBERWILD screenshots (revision v2, 1 Des 2026 ~23:50–02:00 WIB)

All four are real renders of the game's own code in headless Chrome
(1280x720, staged deterministically from the sim via `game/src/shots.js`;
same seed = same frame). Taken with:
`chrome --headless=new --screenshot --window-size=1280,720
--virtual-time-budget=6000 http://localhost:8080/?shot=<name>&seed=<seed>`,
then converted to JPEG (quality 70) — no edits, no compositing.

## Why quality 70, not 3
The v1 pipeline used JPEG quality 3. Re-tested in v2: PIL quality 3 turns
the HUD text into unreadable blocks (20 KiB, "78/100" illegible) — the
judge could not read the numbers the revision exists to show. Quality 70
keeps every number legible at 51–75 KiB per shot, matching the v1 file
sizes (75–93 KiB) and far under the 256 KiB limit. The limit is a size
cap, not a quality target; legibility wins.

## Chosen (in repo/screenshots/)
- `1-cover.jpg` — `?shot=cover&seed=21`. WHY: the most dramatic shot is the
  cover — deep night, the ember burning LV 4 (LIGHT 272, +3 wolves drawn),
  Ash 2.2x and zoomed 2.6x so he reads ~148px on the judge's 768-wide
  cover (was ~18px), a DIRE WOLF with its name + purple HP bar in screen
  space, two wolves circling, the twist headline "FEED THE EMBER — ITS
  LIGHT IS YOUR WALL — AND YOUR BAIT" in the biggest letters, the EMBER
  panel with the numbers, HP 78 / hunger 64 (the night has cost
  something), fire + shelter built, score strip "Gathered 26 · Wolves
  slain 3 · Built 4". Seed 21 for the denser forest.
- `2-gather.jpg` — `?shot=gather&seed=7`. WHY: the gather loop — morning,
  a pine just felled, "+2 wood" floating up, Wood 8 in the hotbar, a wolf
  watching from the treeline, berry bush and rock in reach, the pond and
  a dirt path in frame. The ember panel reads "NO FIRE — craft a campfire
  (1) to begin": the before-state of the twist.
- `3-build.jpg` — `?shot=build&seed=7`. WHY: the "something built" proof —
  fresh shelter + campfire at midday (EMBER LV 1, LIGHT 188), the craft
  panel readable with all four recipes and costs, a "+25 hunger" floater
  from eating a berry, banked resources in the hotbar, "Gathered 30 ·
  Wolves slain 0 · Built 4". The build loop, readable at a glance.
- `4-win.jpg` — `?shot=win&seed=7`. WHY: the victory screen — "EMBER
  KEEPER", three nights survived, the score broken down into its five
  ledger terms (3000 + 480 + 750 + 600 + 800 = 5630, GRADE S), and a
  reason to play again. Proof the game can be won.

## Verification (v2)
- Probe (`window.__probe` + `probe-check.mjs`, CDP live): **Probe ALL PASS**
  on all four shots — ledger closes, ember/light/wolves/finalGold match the
  canon, every HUD panel in-frame and ≥40×20, no forbidden overlaps.
  Expect files: `rev/probe-expect-{cover,gather,build,win}.json`.
- Human visual review (G-1): all four shots viewed at full size; two
  rounds of fixes (HUD crash from a missing import, dire-wolf label
  placement, fire/shelter separation). No shot got worse; nothing reverted.
- Canon: `game/src/state.js` — LEDGER_FINAL 5630, ledger closes on every
  shot; the win shot's live score equals the canon total.

## Rejected variants
- v1 `1-cover.jpg` (day afternoon, Ash ~30px, flat world, no twist): the
  whole reason for this revision — see `EMBERWILD-REV-ANALYSIS.md`.
- v1 `2-night.jpg` / `4-gather.jpg`: superseded by the new cover (night)
  and `2-gather.jpg`; the old files are removed, not kept.
- Title screen (`?seed=7`, no shot): renders fine (EMBERWILD title +
  controls + the twist line), but the judge's first criterion counts
  gameplay frames, so no title shot is submitted.
