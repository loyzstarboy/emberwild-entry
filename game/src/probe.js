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
      ...extraCanon,
    },
  };
}
