// Sunset Kart Grand Prix — submission entrypoint for Node 22.
// The game itself is static files under game/; this program hands it in
// by copying game/ and screenshots/ to the output directory and writing
// dossier.json with the kit's vendored buildDossier, unchanged.
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const rootDir = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function copyTree(name: string): void {
  const from = join(rootDir, name);
  if (existsSync(from)) {
    cpSync(from, join(outputDir, name), { recursive: true });
  }
}

mkdirSync(outputDir, { recursive: true });
copyTree('game');
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
copyTree('screenshots');

const dossierText = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outputDir, 'dossier.json'), dossierText);
console.log(`Sunset Kart Grand Prix hand-in complete: ${outputDir}`);
