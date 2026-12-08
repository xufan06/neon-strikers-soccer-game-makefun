// Neon Strikers — Pocket Cup: the hand-in program for the make.fun
// "Make the best soccer game" bounty (Node 22, standard library only).
//
// What it does, in order:
//   1. copies the static game (game/) and the screenshots (screenshots/)
//      from this repository into the output directory — /output inside
//      the grader, or $MAKEFUN_OUTPUT_DIR when run locally;
//   2. asks the vendored make.fun library to build dossier.json, the
//      summary the AI judge reads, from exactly those copied files;
//   3. prints a one-line hand-in summary with the dossier's size, so a
//      local run shows at a glance that the entry is complete.
//
// Run it locally the same way the kit suggests:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const repoDir = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The gate's own limits for this competition, mirrored so a local run
// refuses anything the grader would refuse: the dossier's source text is
// capped, at most four screenshots of at most 256 KiB each, and the game
// tree stays far below the file-count and byte ceilings.
const gateCaps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyHandIn() {
  mkdirSync(outDir, { recursive: true });
  cpSync(join(repoDir, 'game'), join(outDir, 'game'), { recursive: true });
  mkdirSync(join(outDir, 'screenshots'), { recursive: true });
  const shotsDir = join(repoDir, 'screenshots');
  if (existsSync(shotsDir)) {
    cpSync(shotsDir, join(outDir, 'screenshots'), { recursive: true });
  }
}

function handInSummary(dossierBytes: number) {
  const gameFiles = readdirSync(join(outDir, 'game'), { recursive: true }).length;
  const shotFiles = readdirSync(join(outDir, 'screenshots')).length;
  return `neon-strikers: handed in the Pocket Cup — ${gameFiles} game files and ${shotFiles} screenshots; dossier.json is ${dossierBytes} bytes`;
}

copyHandIn();
try {
  const dossier = buildDossier(outDir, gateCaps);
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  console.log(handInSummary(dossier.length));
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`neon-strikers: the dossier was refused: ${err.message}`);
  }
  throw err;
}
