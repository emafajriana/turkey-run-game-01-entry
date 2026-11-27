// Turkey Run — the hand-in program (Node 22, standard library only).
// It copies this repository's game/ and screenshots/ into the output
// directory and writes /output/dossier.json with the kit's vendored
// make.fun library, exactly as the competition's rules describe.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The program never removes the output directory itself — the grader
// owns /output and runs as an unprivileged user, so deleting it would
// fail the run. It only creates the directories it needs inside it
// and clears the children of the screenshots folder it is about to
// fill, so a repeated run stays byte-identical.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outDir, { recursive: true });
// Clear only the children of the output folders (never the output
// directory itself): a stale file from an earlier run must not survive
// into this one, and two runs must still write the same bytes.
const gameOut = join(outDir, 'game');
mkdirSync(gameOut, { recursive: true });
for (const name of readdirSync(gameOut)) {
  rmSync(join(gameOut, name), { recursive: true, force: true });
}
cpSync(join(repoRoot, 'game'), gameOut, { recursive: true });

const shotsOut = join(outDir, 'screenshots');
mkdirSync(shotsOut, { recursive: true });
for (const name of readdirSync(shotsOut)) {
  rmSync(join(shotsOut, name), { recursive: true, force: true });
}
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), shotsOut, { recursive: true });
}

// The caps are the scorer's own: at most 4 screenshots of 256 KiB,
// at most 993 files / 48 MiB under game/, paths under 1000 bytes.
writeFileSync(
  join(outDir, 'dossier.json'),
  buildDossier(outDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  }),
);
