#!/usr/bin/env node
// Small thumbnails of the gallery paintings for All apps: `npm run thumbs [-- <key>] [--dry-run]`.
// Each app/assets/gallery/<key>-<style>.jpg gets thumbs/<key>-<style>.jpg at 256x134 (about 10-15 KB),
// so lists never decode the 1920x1080 paintings. Existing thumbnails are kept.
import {readdirSync, existsSync, mkdirSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const dir = root + 'app/assets/gallery/', out = dir + 'thumbs/';
const args = process.argv.slice(2), dry = args.includes('--dry-run'), key = args.find(a => !a.startsWith('--'));
const paintings = readdirSync(dir).filter(f => /^[a-z0-9-]+-(watercolour|gouache|impressionist|japanese)\.jpg$/.test(f) && (!key || f.startsWith(key + '-')));
if (key && !paintings.length) { console.error('No paintings for ' + key); process.exit(1); }
if (!dry) mkdirSync(out, {recursive: true});
let failed = 0;
for (const f of paintings) {
  const style = f.replace(/\.jpg$/, '').split('-').pop(), target = out + f;
  if (dry) { console.log('THUMB ' + style + ' app/assets/gallery/thumbs/' + f); continue; }
  if (existsSync(target)) continue;
  const r = spawnSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', dir + f, '-vf', 'scale=256:-2:flags=lanczos,crop=256:134', '-q:v', '5', target]);
  if (r.status !== 0) { failed++; console.error(f + ': ' + r.stderr); } else console.log('thumbs/' + f);
}
process.exit(failed ? 1 : 0);
