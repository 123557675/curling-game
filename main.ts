// Button House hand-in (Node 22): copies game/ and screenshots/ to
// /output and writes dossier.json with the vendored make.fun library.
// Outside the grader: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  // Screenshots are committed as base64 text (*.jpg.b64) because the
  // upload path used for this repository only carries UTF-8 files;
  // decode them back to the original JPEG captures here. Plain
  // .jpg/.png files, when present, are copied as-is.
  for (const name of readdirSync(join(here, 'screenshots'))) {
    if (name.endsWith('.b64')) {
      const b64 = readFileSync(join(here, 'screenshots', name), 'utf8');
      writeFileSync(join(out, 'screenshots', name.slice(0, -4)), Buffer.from(b64, 'base64'));
    } else if (/\.(jpg|jpeg|png)$/i.test(name)) {
      cpSync(join(here, 'screenshots', name), join(out, 'screenshots', name));
    }
  }
}
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
console.log('dossier.json written to', out);
