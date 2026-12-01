# SHOTS — EMBERWILD screenshots (revision v4, 2 Des 2026 ~01:00–02:00 WIB)

All four are real renders of the game's own code in headless Chrome
(1280x720, staged deterministically from the sim via `game/src/shots.js`;
same seed = same frame). Taken with:
`chrome --headless=new --screenshot --window-size=1280,720
--virtual-time-budget=6000 http://localhost:8080/?shot=<name>&seed=<seed>`,
then converted to JPEG (quality 70) — no edits, no compositing.

## What changed in v4 vs v3 (user verdict on v3 preview 00:49 WIB:
## "kurang kasih kesan hidup", "rendernya masih keliatan polos",
## "karakter bisa dibuat lebih hidup ga?", "grafiknya apa ga bisa kaya
## referensi yang gua kasih? lebih real" — reference: LANTERNFALL v3,
## painterly + textured + atmospheric. Canvas 2D cannot fully match a
## painterly style in one revision; v4 closes the gap as far as it can.)
- **Ash is a person now, not a pawn:** a REAL FACE — skin oval inside
  the hood, almond eyes with amber iris + pupil + glint that look toward
  the fire, determined brows, nose shadow, mouth hint (a bug was fixed:
  the brows sloped the wrong way and read worried, not determined).
  Cloak rim light — warm orange on the fire side, cool blue on the far
  side — so the body has a lit side and a shadow side. A long cast
  shadow on the ground, away from the fire, so Ash stands ON the world.
  Belt + satchel, cloak folds, hem flare in action poses, and a
  woodman's axe (handle + steel head with a bright edge) in the chop
  pose instead of a bare hand.
- **Wolves are beasts now:** fur strokes along the back, a pale chest
  ruff, glowing red eyes (soft halo + glint, not flat dots), long cast
  shadows, and the EMBER BEHEMOTH has a spiked mane along its back ridge so
  it reads bigger, older, hungrier than a normal wolf.
- **HUD portrait is a face too:** skin + eyes + brows + nose hint in
  the health-bar portrait, same recipe as the in-world face.
- **Trees are trees:** bark trunk (dark strokes + sunlit edge),
  visible branches, leaf-cluster scallops along the canopy, a brighter
  sunlit rim, and long shadows at night — no more blobs or triangles.
- **Ground has texture:** terrain patches with TONES (moss / dark loam
  / dry grass), 150 fallen leaves, 80 pebbles, ground dots 800→1400,
  grass tufts with 5 individual blades + pale tips; rocks have facet
  lines + moss caps; bushes have leaf-cluster scallops + lighter crowns.
- **Lighting is layered:** the fire glow is now 3 concentric radials
  (white-hot core → orange → deep red), the ember bed glows, a cool
  moonlight fill washes in from the upper-left, and there is a SECOND
  light source — a lantern on a post (cover + win), with its own hole
  in the darkness and its own warm glow. Fireflies 42→64.
- **Water reflects:** the pond now mirrors dark canopy shapes and has
  drifting shimmer streaks on top of the existing ripples.
- **Atmosphere has depth:** aerial-perspective haze at the top of the
  frame (lighter by day, cold blue at night) and a stronger night
  vignette (0.22 vs 0.16).
- **Staging fixes:** cover — the EMBER BEHEMOTH moved down (120,-60 →
  120,-30) so its head + glowing eyes + open jaw clear the headline
  box and the craft panel (in v3 it was half-tucked behind them);
  win — zoom 1.2→1.5 with camOffsetX 380→304, so Ash + fire read
  bigger beside the ledger while Ash stays at the same screen x.
- Canon unchanged: ember 4, LIGHT 272, +3 wolves, FUEL 199s, NIGHT
  2/3, HP 78, hunger 64, Gathered 26, Wolves slain 3, Built 4 on cover;
  ledger 5630 · GRADE S on win.
- **ASHFALL adoption (feed reference #2, 00:58 WIB — patterns, not
  content):** (A) the boss — the alpha is renamed **EMBER BEHEMOTH**
  and staged 1.3× bigger again (2.34× a normal wolf), with glowing
  ember cracks across its flank, a bigger ember-orange callout + HP
  bar, and the name in the threats panel, the spawn message and the
  log. It dominates the cover like a boss, not a big dog. (B) Ash's
  signature gear — a belt-hung **EMBER LANTERN** (brass frame, live
  ember core, soft glow), visible in every pose: the tool he feeds
  the fire with, and what makes him recognizable at a glance.
  NOT adopted: (C) content counts — our honest counts are small
  (4 crafts · 2 creatures · 3 nights · 2 structures) and highlighting
  them would signal LOW depth, the opposite of the ASHFALL signal;
  no numbers were inflated. (D) a new stat bar — the EMBER panel
  already IS our thematic 3rd stat block (ember LV + light + fuel);
  a redundant FUEL bar would duplicate it and risk HUD overlap.

## Verification (v4, 2 Des 2026 ~02:00 WIB)
- Probe (`window.__probe` + `probe-check.mjs`, CDP live): **Probe ALL PASS**
  on all four shots — ledger closes, ember/light/wolves/finalGold match the
  canon, every HUD panel in-frame and ≥40×20, no forbidden overlaps.
  Driver: `rev/probe-v4.sh`. Expect files unchanged from v3 (the canon
  numbers did not move; the wolf move + win zoom are staging/camera only,
  and the probe asserts layout + canon, not wolf pixels).
- Human visual review (G-1): all four shots viewed at full size, two
  rounds of fixes — the behemoth moved down out of the headline (its
  head was tucked behind the title box), the brow direction fixed
  (sloped worried, now determined). Cover, gather, build and win are
  all clearly more alive and more detailed than v3; nothing regressed.
  Then the ASHFALL round: the behemoth staged bigger, and one more
  fix — the wolf moved down again so its callout clears the headline
  (it had covered the headline's final "T"). Re-probed after the move:
  Probe ALL PASS ×4 again.
- JPGs: 1280×720, quality 70 — 1-cover 84.8 KiB, 2-gather 55.2 KiB,
  3-build 63.3 KiB, 4-win 69.6 KiB (all ≤256 KiB).

## What changed in v3 vs v2 (user critique 00:22 WIB: v2 "good but
## still lacking, less realistic, less alive, less interesting")
- **Action poses (highest impact):** Ash and the wolves no longer stand
  still. Cover: Ash mid-feed, leaning into the ember as it flares; a
  DIRE WOLF frozen mid-leap at the light's edge (stretched body, extended
  legs, open jaw, ghost-trail); a second wolf low in a stalking crouch.
  Gather: Ash mid-swing, chop arc + motion echo + wood chips in the air.
  Build: Ash tending the fire. Win: Ash facing the viewer, spear in hand.
- **Texture:** trees are irregular overlapping canopy blobs (3 tones +
  sunlit/shade blobs), not triangles; ground denser (grass 130→220,
  dots 520→800, flowers 60→80); wolves have two-tone fur (lighter belly,
  dark back ridge, pink inner ear, lighter muzzle); Ash has cloak folds,
  belt + satchel, two eyes; the campfire has a white-hot core, drifting
  smoke puffs and a flare mode (flame ×1.35, sparks ×3, flare ring).
- **Ambient life:** gull-shaped birds in gather/build/win (fixed positions,
  clear of the HUD), pond ripples (2 expanding rings), smoke from the
  fire; fireflies kept.
- **LANTERNFALL patterns adopted (feed reference, 00:28 WIB — patterns,
  not content):** (A) threat telegraphing — a dashed red LUNGE line from
  the leaping dire wolf to Ash with a "LUNGE 0.6s" tag, plus an INCOMING
  THREATS panel (live distances in metres: DIRE WOLF · 13m, WOLF ×2 ·
  17m); (B) weather as a mechanic — the build shot is a RAIN SQUALL:
  rain already burned campfire fuel 1.6× faster, shrank the flame 30%
  and the light 25% (world.js/render.js); now the rain is visible and a
  weather strip states the effect in numbers; (C) combat feedback — the
  LUNGE tag + existing "+2 wood"/"-15" floaters; (D) Ash's portrait —
  a hooded mini-portrait with gold eyes in the health bar; (E) a minimap
  (EMBERWOOD — pond, clearing, fire, shelter, Ash, wolves as live dots).
  NOT adopted: extra craft recipes (2 more rows would collide with the
  score strip) — craft stays at 4.
- **Cover = action moment:** re-staged as Ash feeding the flaring ember
  while the dire wolf leaps in. Headline + EMBER panel unchanged.
- **Win = scene, not spreadsheet:** dawn gradient + sun glow wash over
  the world; the camera frames Ash + shelter + big campfire LEFT of the
  ledger (camOffsetX), so the hero and the fire show beside the score,
  not behind it. Ledger unchanged: 5630 · GRADE S.
- **Numbers unchanged:** ember 4 / LIGHT 272 / wolves drawn +3 / FUEL
  199s / NIGHT 2/3 / HP 78 / hunger 64 / Gathered 26 / Wolves slain 3 /
  Built 4 on the cover; ledger 3000+480+750+600+800 = 5630 on the win.

## Why quality 70, not 3
The v1 pipeline used JPEG quality 3. Re-tested in v2: PIL quality 3 turns
the HUD text into unreadable blocks (20 KiB, "78/100" illegible) — the
judge could not read the numbers the revision exists to show. Quality 70
keeps every number legible at 51–75 KiB per shot, matching the v1 file
sizes (75–93 KiB) and far under the 256 KiB limit. The limit is a size
cap, not a quality target; legibility wins.

## Chosen (in repo/screenshots/) — v3
- `1-cover.jpg` — `?shot=cover&seed=21`. WHY: the most dramatic shot is the
  cover — deep night, the ember burning LV 4 (LIGHT 272, +3 wolves drawn),
  Ash 2.2x and zoomed 2.6x so he reads ~148px on the judge's 768-wide
  cover (was ~18px), a DIRE WOLF with its name + purple HP bar in screen
  space, two wolves circling, the twist headline "FEED THE EMBER — ITS
  LIGHT IS YOUR WALL — AND YOUR BAIT" in the biggest letters, the EMBER
  panel with the numbers, HP 78 / hunger 64 (the night has cost
  something), fire + shelter built, score strip "Gathered 26 · Wolves
  slain 3 · Built 4". Seed 21 for the denser forest.
  **v3:** Ash mid-feed as the ember flares; the DIRE WOLF mid-leap with
  a dashed red LUNGE line + "LUNGE 0.6s" tag; a wolf low in a stalking
  crouch; INCOMING THREATS panel (DIRE WOLF · 13m, WOLF ×2 · 17m);
  Ash's portrait in the health bar; EMBERWOOD minimap; blob-canopy trees.
- `2-gather.jpg` — `?shot=gather&seed=7`. WHY: the gather loop — morning,
  a pine just felled, "+2 wood" floating up, Wood 8 in the hotbar, a wolf
  watching from the treeline, berry bush and rock in reach, the pond and
  a dirt path in frame. The ember panel reads "NO FIRE — craft a campfire
  (1) to begin": the before-state of the twist.
  **v3:** Ash frozen mid-swing (chop arc + echo + wood chips); birds in
  the sky; pond ripples; blob-canopy trees; denser ground; threats panel
  + minimap.
- `3-build.jpg` — `?shot=build&seed=7`. WHY: the "something built" proof —
  fresh shelter + campfire at midday (EMBER LV 1, LIGHT 188), the craft
  panel readable with all four recipes and costs, a "+25 hunger" floater
  from eating a berry, banked resources in the hotbar, "Gathered 30 ·
  Wolves slain 0 · Built 4". The build loop, readable at a glance.
  **v3:** a RAIN SQUALL — visible rain streaks, a weather strip ("RAIN
  SQUALL · FUEL 1.6x · FLAME -30%") and a log line ("Rain moves in — the
  fire burns lower."); Ash tending the fire; a wolf watching from the
  treeline; birds; threats panel + minimap.
- `4-win.jpg` — `?shot=win&seed=7`. WHY: the victory screen — "EMBER
  KEEPER", three nights survived, the score broken down into its five
  ledger terms (3000 + 480 + 750 + 600 + 800 = 5630, GRADE S), and a
  reason to play again. Proof the game can be won.
  **v3:** a dawn SCENE, not a dark overlay — gold gradient + sun glow,
  Ash + shelter + big campfire visible LEFT of the ledger (camera offset),
  birds in the morning sky; the ledger itself unchanged.

## Verification (v3, 2 Des 2026 ~01:00 WIB)
- Probe (`window.__probe` + `probe-check.mjs`, CDP live): **Probe ALL PASS**
  on all four shots — ledger closes, ember/light/wolves/finalGold match the
  canon, every HUD panel in-frame and ≥40×20, no forbidden overlaps.
  Log: `rev/probe-v3.log`; driver: `rev/probe-v3.sh`.
  Expect files: `rev/probe-expect-{cover,gather,build,win}.json` (unchanged
  from v2 — the canon numbers did not move).
- Kit check: see `rev/check-v3-emberwild.log` (local commit SHA in the log).
- Human visual review (G-1): all four shots viewed at full size, three
  rounds of fixes — birds redrawn bolder (too thin), threats panel moved
  from bottom-left to the right side (it hid the crouching wolf), the
  LUNGE! floater removed (redundant with the telegraph line + tag),
  build birds moved off the clock, win birds moved off the title, rain
  staged after the last tick (stepDayNight cleared it). No shot got worse;
  nothing reverted.
- Canon: `game/src/state.js` — LEDGER_FINAL 5630, ledger closes on every
  shot; the win shot's live score equals the canon total.
- JPGs: 1280×720, quality 70 — 1-cover 77.9 KiB, 2-gather 51.3 KiB,
  3-build 61.3 KiB, 4-win 67.3 KiB (all ≤256 KiB).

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
