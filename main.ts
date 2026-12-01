// EMBERWILD — hand-in script (Node 22, standard library only).
//
// The game is the static files under game/ beside this file (a desktop
// browser loads game/index.html offline — ES modules, no library, no
// network). This program hands the game in: it copies game/ and
// screenshots/ into the output directory and writes dossier.json there
// with the vendored make.fun library, the summary the judge reads.
//
// In the grader the output directory is /output. Outside the grader,
// MAKEFUN_OUTPUT_DIR stands in for it — run it locally first and read
// the dossier before submitting:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Serve the game locally with `node serve.ts`, then open
// http://localhost:8080.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DossierError,
  type DossierCaps,
} from './vendor/makefun-game.ts';

// This file lives at the repository root; the game and the screenshots
// live beside it. The hand-in directory is /output in the grader.
const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps for this competition (reference/gate.json): at most
// 4 screenshots of 256 KiB each, at most 993 files / 48 MiB under game/,
// paths under 1000 bytes, and the dossier text itself under 160 KiB.
const dossierCaps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(outputDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), {
    recursive: true,
  });
}

try {
  const dossier = buildDossier(outputDir, dossierCaps);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  console.log(`EMBERWILD hand-in written to ${outputDir}`);
} catch (error) {
  if (error instanceof DossierError) {
    // buildDossier stops at its first refusal; its message names the cap
    // and the path over it. The grader keeps a run's output from you, so
    // a local run (above) is where this is read before submitting.
    console.error(`main.ts: no dossier.json written: ${error.message}`);
    process.exitCode = 1;
  } else {
    throw error;
  }
}
