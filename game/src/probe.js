// EMBERWILD probe — aturan 2. buildProbe(world) dibaca checker
// (probe-check.mjs) dari window.__probe tiap frame: camera, layout (box
// tiap panel/HUD) dan angka kanon yang dihitung ulang dari ledger —
// verifikasi dari DATA, bukan dari piksel/OCR.
// Pasang di main.js: window.__probe = buildProbe(world) di setiap frame.
import { LEDGER, LEDGER_FINAL, ledgerSum, ledgerFor, winScore, worldEmber, emberLightRadius, emberWolvesDrawn } from './state.js';

export function buildProbe(world, extraCanon = {}) {
  const rows = ledgerFor(world);
  const sum = ledgerSum(rows);
  const score = winScore(world);
  const ember = worldEmber(world);
  return {
    camera: world.camera,
    // layout: { panelName: { x, y, w, h }, ... } — box tiap panel/HUD.
    // Nama panel STABIL antar versi (checker memakai nama ini di --expect).
    layout: world.layout,
    canon: {
      ledger: {
        // Per-baris: nilai tiap baris ledger (checker membandingkan dengan HUD).
        rows: Object.fromEntries(rows.map((r) => [r.key, r.value])),
        sum,
        // The ledger closes when its rows sum to the live win score.
        finalOk: sum === score,
        // In the staged win shot, the live score must equal the canon total.
        canonOk: world.phase === 'win' ? score === LEDGER_FINAL : true,
      },
      finalGold: score,
      canonGold: LEDGER_FINAL,
      // The twist, as numbers: ember level, light radius, wolves drawn.
      ember,
      lightRadius: ember > 0 ? emberLightRadius(ember) : 0,
      wolvesDrawn: emberWolvesDrawn(ember),
      // v6 — the four thematic stats, as numbers (the HUD bars show them).
      warmth: Math.ceil(world.player.warmth),
      stamina: Math.ceil(world.player.stamina),
      // v8 — the trap system, as numbers (the probe asserts them per
      // shot: a snare in the world, a rabbit caught, rabbits roaming).
      rabbitsSnared: world.rabbitsSnared || 0,
      snares: world.structures.filter((s) => s.kind === 'snare').length,
      snaresArmed: world.structures.filter((s) => s.kind === 'snare' && s.armed).length,
      rabbits: (world.rabbits || []).length,
      // v8 — berry bushes, as numbers (the visual must match the state:
      // a harvested bush shows bare branches, a regrowing one shows buds).
      bushesDepleted: world.nodes.filter((n) => n.kind === 'bush' && (n.regrowIn || 0) > 30).length,
      bushesRegrowing: world.nodes.filter((n) => n.kind === 'bush' && (n.regrowIn || 0) > 0 && (n.regrowIn || 0) <= 30).length,
      ...extraCanon,
    },
  };
}
