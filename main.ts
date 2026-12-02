// main.ts — Sunny Plot entry program (Node 22, standard library only).
// Copies game/ and screenshots/ beside it into MAKEFUN_OUTPUT_DIR (default
// /output) and writes /output/dossier.json with buildDossier from
// vendor/makefun-game.ts. Deterministic: two runs write the same bytes.
// Never removes the output directory itself — only its contents.
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import { copyFileSync, existsSync, lstatSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)));
const OUTPUT_DIR = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function clearContents(dir: string): void {
  mkdirSync(dir, { recursive: true });
  for (const entry of readdirSync(dir)) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
}

function copyTree(srcDir: string, destDir: string): void {
  mkdirSync(destDir, { recursive: true });
  const entries = readdirSync(srcDir, { withFileTypes: true }).sort((a, b) =>
    a.name < b.name ? -1 : a.name > b.name ? 1 : 0,
  );
  for (const entry of entries) {
    const src = join(srcDir, entry.name);
    const dest = join(destDir, entry.name);
    const st = lstatSync(src);
    if (st.isSymbolicLink()) throw new Error(`${src}: symbolic links are not allowed in the entry`);
    if (entry.isDirectory()) copyTree(src, dest);
    else if (entry.isFile()) copyFileSync(src, dest);
    else throw new Error(`${src}: not a plain file or directory`);
  }
}

function countFiles(dir: string): number {
  let n = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    n += entry.isDirectory() ? countFiles(join(dir, entry.name)) : 1;
  }
  return n;
}

function capValue(limit: string | null): string {
  if (limit === 'text_max_bytes') return String(DOSSIER_CAPS.text_max_bytes);
  if (limit === 'screenshots.max') return String(DOSSIER_CAPS.screenshots.max);
  if (limit === 'screenshots.max_bytes') return String(DOSSIER_CAPS.screenshots.max_bytes);
  if (limit === 'game_max_files') return String(DOSSIER_CAPS.game_max_files);
  if (limit === 'game_max_bytes') return String(DOSSIER_CAPS.game_max_bytes);
  if (limit === 'game_path_max_bytes') return String(DOSSIER_CAPS.game_path_max_bytes);
  return 'n/a';
}

function main(): void {
  const gameDir = join(REPO_ROOT, 'game');
  const shotsDir = join(REPO_ROOT, 'screenshots');
  if (!existsSync(gameDir)) throw new Error('game/: no such directory next to main.ts');
  if (!existsSync(shotsDir)) throw new Error('screenshots/: no such directory next to main.ts');
  clearContents(OUTPUT_DIR);
  copyTree(gameDir, join(OUTPUT_DIR, 'game'));
  copyTree(shotsDir, join(OUTPUT_DIR, 'screenshots'));
  const gameFiles = countFiles(join(OUTPUT_DIR, 'game'));
  const shotFiles = countFiles(join(OUTPUT_DIR, 'screenshots'));
  let dossier: Uint8Array;
  try {
    dossier = buildDossier(OUTPUT_DIR, DOSSIER_CAPS);
  } catch (err) {
    if (err instanceof DossierError) {
      // Name the cap that refused and the value it was set to, so a failure
      // says exactly what to fix instead of just failing the gate.
      throw new Error(`dossier failed: ${err.message} [limit=${err.limit ?? 'input'} cap=${capValue(err.limit)}]`);
    }
    throw err;
  }
  writeFileSync(join(OUTPUT_DIR, 'dossier.json'), dossier);
  // Verify the output holds exactly what the entry should: game/, screenshots/,
  // dossier.json — nothing else, so a stray file can never sneak into a run.
  const topLevel = readdirSync(OUTPUT_DIR).sort();
  const expected = ['dossier.json', 'game', 'screenshots'];
  if (topLevel.join(',') !== expected.join(',')) {
    throw new Error(`output check failed: expected ${expected.join(', ')}, found ${topLevel.join(', ')}`);
  }
  console.log(`wrote ${OUTPUT_DIR}: ${gameFiles} game files, ${shotFiles} screenshots, dossier ${dossier.length} bytes`);
}

main();
