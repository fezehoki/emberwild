// Emberwild — the entrypoint make.fun runs (Node 22, standard library only).
// It copies this repository's game/ and screenshots/ into /output and writes
// /output/dossier.json with the vendored make.fun library, exactly as the
// sealed scorer expects. Outside the grader, MAKEFUN_OUTPUT_DIR stands in
// for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { lstatSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier, DossierError, DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES,
  GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps for this bounty: at most 4 screenshots of 256 KiB,
// at most 993 files / 48 MiB under game/, every game/ path at most 1000 bytes.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('dossier.json written');
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  for (const line of listProblems(out)) console.error(`  ${line}`);
  process.exitCode = 1;
}

// A short local pre-flight: the caps buildDossier enforces, checked one by
// one so a local run names every problem instead of stopping at the first.
function listProblems(dir) {
  const found = [];
  const num = (v) => v.toLocaleString('en-US');
  const gameDir = join(dir, 'game');
  let entries = 0;
  let bytes = 0;
  const walk = (d, rel) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const p = rel ? `${rel}/${e.name}` : e.name;
      entries += 1;
      if (Buffer.byteLength(p) > GAME_PATH_MAX_BYTES) {
        found.push(`game/${p}: path is ${num(Buffer.byteLength(p))} bytes (max ${num(GAME_PATH_MAX_BYTES)})`);
      }
      const full = join(d, e.name);
      if (e.isDirectory()) walk(full, p);
      else if (e.isFile()) bytes += lstatSync(full).size;
      else found.push(`game/${p}: not a plain file`);
    }
  };
  try {
    walk(gameDir, '');
  } catch {
    found.push('game/ cannot be read');
  }
  if (entries > caps.game_max_files) found.push(`game/ has ${num(entries)} entries (max ${num(caps.game_max_files)})`);
  if (bytes > caps.game_max_bytes) found.push(`game/ is ${num(bytes)} bytes (max ${num(caps.game_max_bytes)})`);
  const index = join(gameDir, 'index.html');
  if (!existsSync(index)) found.push('game/index.html is missing');
  else if (lstatSync(index).size > INDEX_HTML_MAX_BYTES) {
    found.push(`game/index.html is ${num(lstatSync(index).size)} bytes (max ${num(INDEX_HTML_MAX_BYTES)})`);
  }
  const shotsDir = join(dir, 'screenshots');
  let shots = [];
  try {
    shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
  } catch {
    found.push('screenshots/ cannot be read');
  }
  const maxShots = Math.min(caps.screenshots.max, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots.max_bytes, DOSSIER_MAX_BYTES);
  if (shots.length === 0) found.push('screenshots/ holds no image');
  if (shots.length > maxShots) found.push(`screenshots/ has ${shots.length} files (max ${maxShots})`);
  for (const name of shots) {
    const size = lstatSync(join(shotsDir, name)).size;
    if (size > maxShotBytes) found.push(`screenshots/${name} is ${num(size)} bytes (max ${num(maxShotBytes)})`);
  }
  return found;
}
