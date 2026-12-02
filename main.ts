// VOID RESONANCE — the hand-in. This program copies this directory's
// game/ and screenshots/ to the output directory and writes
// dossier.json, the summary the judge reads, with the vendored make.fun
// library. It is Node 22, standard library only, no build and no install:
// run `node main.ts` from anywhere — every path is resolved from this
// file's own location, never from the working directory, because the
// grader runs `node /bot/main.ts` with cwd `/`.
//
// The game is an orbit slingshot: hold the comet inside a planet's amber
// resonance ring to charge a meter, cash it out at x2, tune the ring to
// another planet. Four priced systems, each with its own verb, resource
// and arithmetic: RESONATE 5 shards, TUNE 10 shards (3 per run), BURST
// 10 shards, ORBIT LOCK 5 shards. Boss: THE VOID KING, HP 3/7, PULL 8s
// -> DEVOUR 4s -> COOL 6s, every step telegraphed. Second threat: FLARES
// 2 INCOMING, 5s, plus the planet's pull while holding in the ring.
//
// Serve it locally with `node serve.ts` if one is present, then open
// http://localhost:8080. Outside the grader's container,
// MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { chmodSync, cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

// Where this file lives, and where the hand-in goes. import.meta.url is
// the only anchor: the grader's cwd is /, and a relative path would point
// at nothing.
const here = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The hand-in itself: the game, then the screenshots, then the dossier.
mkdirSync(outDir, { recursive: true });
cpSync(join(here, 'game'), join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

// The scorer's own caps (the bounty's gate.json): only text_max_bytes
// shapes the bytes; the others refuse an entry the scorer would refuse —
// more than 4 screenshots or one over 256 KiB; more than 993 files in
// game/ or 48 MiB of game files, in all, or a path under game/ over 1000
// bytes. game/ counts beside /output's own 1000-entry cap, its
// screenshots/ and dossier.json, so 993 game entries plus those make 1000.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

const dossierPath = join(outDir, 'dossier.json');
try {
  // buildDossier returns the dossier as canonical JSON bytes. They go to
  // disk exactly as returned — never re-serialised, never stringified —
  // so the dossier the scorer rebuilds from game/ and screenshots/ is
  // byte-identical to this one.
  const dossier = buildDossier(outDir, caps);
  writeFileSync(dossierPath, dossier, { mode: 0o644 });
  // The mode on the write is masked by the umask; the explicit chmod
  // after it makes 0644 hold whatever the umask says.
  chmodSync(dossierPath, 0o644);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier refuses a hand-in it cannot describe. A local run is
  // where you read this before you submit: the grader keeps a run's
  // output from you, so print the refusal and exit 1 here.
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
