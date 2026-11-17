#!/usr/bin/env node
// Paintings for the gallery Home, made on the Mac: `npm run art -- <key> [--only <style>] [--force] [--dry-run]`.
// Reads art/recipes/<key>.json, asks the OpenAI image API for one painting per style, keeps the raw PNGs in
// .local/art/<key>/ and writes 1920x1080 crops to app/assets/gallery/<key>-<style>.jpg.
// The key comes only from OPENAI_API_KEY and is never printed or written. Nothing here runs on the TV.
import {readFileSync, writeFileSync, existsSync, mkdirSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const STYLES = ['watercolour', 'gouache', 'impressionist', 'japanese'];
const BASE = "A museum-quality fine-art painting made for Samsung The Frame's Art Mode, wide 3:2 landscape. " +
  'High-key and light overall: a pale paper, cream or soft pastel ground, generous air and negative space, a soft matte surface. ' +
  'No black backgrounds, no glow, no neon, no gloss, no 3D-render or digital look, nothing photographic. ' +
  'Be inventive, a little experimental and abstract: an unexpected composition, cropping or scale is welcome, as long as it stays beautiful and calm enough to hang on a living-room wall. ' +
  'It must still be recognisable as {brand} from across the room: {cues} ';
const MARK = 'The scene is the subject; the brand mark is a small, discovered detail inside it, never a big flat logo in the middle of an empty background. ' +
  '{mark} appears exactly once, painted in the same medium and hand as everything else: {scene} ' +
  'Keep its silhouette faithful and in its brand colour, about 8-15% of the canvas width. ' +
  'Apart from that mark: no text, no letters, no numbers, no signature, no watermark, no UI, no screens. ';
const STYLE = {
  watercolour: 'Style: loose, wet-in-wet contemporary watercolour and ink on cold-pressed cream paper: pigment pooling and blooming, backruns, granulation, salt texture and splatter, translucent layered washes, faint graphite underdrawing left visible, mostly empty luminous paper.',
  gouache: 'Style: mid-century modern abstract painting in flat matte gouache: bold rounded shapes and thick ribbon-like bands that loop, bend and overlap, soft hand-painted edges and visible brush texture, a warm pastel ground, like a contemporary gallery print.',
  impressionist: 'Style: 19th-century French impressionist plein-air oil painting on canvas: broken visible brushstrokes, luminous pale light, coloured lilac and blue shadows, soft hazy atmosphere.',
  japanese: 'Style: contemporary Japanese pop illustration: meticulous fine-line drawing with soft flat pastel colour on a pale blush, peach or sky ground, many tiny repeated motifs scattered through the space, a small dreamy house in a dense detailed garden along the bottom, whimsical and serene.'
};

function fail(message) { console.error(message); process.exit(1); }
// OPENAI_BASE_URL exists for tests (a closed local port); real runs use the OpenAI API.
const API = (process.env.OPENAI_BASE_URL || 'https://api.openai.com').replace(/\/$/, '');
// API errors can echo a masked key; strip anything key-like before printing.
const safe = text => String(text).replace(/sk-[A-Za-z0-9_*.-]+/g, '[key]');
export function promptFor(recipe, style) {
  return BASE.replace('{brand}', recipe.name).replace('{cues}', recipe.cues) +
    MARK.replace('{mark}', recipe.mark).replace('{scene}', recipe.scenes[style]) + STYLE[style];
}

const args = process.argv.slice(2), key = args.find(a => !a.startsWith('--') && args[args.indexOf(a) - 1] !== '--only');
const only = args.includes('--only') ? args[args.indexOf('--only') + 1] : null;
const force = args.includes('--force'), dry = args.includes('--dry-run');
if (!key || !/^[a-z0-9-]+$/.test(key)) fail('usage: npm run art -- <key> [--only <style>] [--force] [--dry-run]');
const file = root + 'art/recipes/' + key + '.json';
if (!existsSync(file)) fail('No recipe at art/recipes/' + key + '.json');
const recipe = JSON.parse(readFileSync(file, 'utf8'));
for (const f of ['name', 'cues', 'mark', 'scenes', 'titles', 'brand', 'mat', 'veil', 'kind']) if (!recipe[f]) fail('Recipe is missing "' + f + '"');
if (only && !STYLES.includes(only)) fail('Unknown style: ' + only + ' (one of ' + STYLES.join(', ') + ')');
const styles = only ? [only] : STYLES;

if (dry) { for (const s of styles) console.log('PROMPT ' + s + ' ' + promptFor(recipe, s)); process.exit(0); }
if (!process.env.OPENAI_API_KEY) fail('OPENAI_API_KEY missing: export it in this shell, then run again.');

const rawDir = root + '.local/art/' + key + '/', outDir = root + 'app/assets/gallery/';
mkdirSync(rawDir, {recursive: true});
let failed = 0;
await Promise.all(styles.map(async style => {
  const out = outDir + key + '-' + style + '.jpg', raw = rawDir + 'raw-' + style + '.png';
  if (existsSync(out) && !force) { console.log(style + ': exists, skipped (use --force to remake)'); return; }
  let res, body;
  try {
    res = await fetch(API + '/v1/images/generations', {
      method: 'POST',
      headers: {'Content-Type': 'application/json', Authorization: 'Bearer ' + process.env.OPENAI_API_KEY},
      body: JSON.stringify({model: 'gpt-image-2.6-sunburst', quality: 'high', size: '1536x1024', prompt: promptFor(recipe, style)})
    });
    body = await res.json().catch(() => ({}));
  } catch (error) { failed++; console.error(style + ': failed: could not reach the image API (' + (error.cause && error.cause.code || error.message) + ')'); return; }
  const b64 = body.data && body.data[0] && body.data[0].b64_json;
  if (!res.ok || !b64) { failed++; console.error(style + ': failed: ' + safe((body.error && body.error.message) || (res.ok ? 'no image in the response' : 'HTTP ' + res.status))); return; }
  writeFileSync(raw, Buffer.from(b64, 'base64'));
  const ff = spawnSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', raw, '-vf', 'scale=1920:1280:flags=lanczos,crop=1920:1080', '-q:v', '4', out]);
  if (ff.status !== 0) { failed++; console.error(style + ': crop failed: ' + ff.stderr); return; }
  console.log(style + ': app/assets/gallery/' + key + '-' + style + '.jpg');
}));

// Thumbnails for All apps, for whatever paintings now exist for this key.
spawnSync(process.execPath, [root + 'scripts/make-thumbs.mjs', key], {stdio: 'inherit'});
const norm = recipe.name.toLowerCase().replace(/[^a-z0-9]/g, '');
console.log('\nTHEMES entry for app/gallery.js (add an icon path if there is one):');
console.log("    '" + norm + "': { art: '" + key + "', names: ['" + norm + "'], label: " + JSON.stringify(recipe.name) + ', kind: ' + JSON.stringify(recipe.kind) +
  ", brand: '" + recipe.brand + "', mat: '" + recipe.mat + "', veil: '" + recipe.veil + "',\n      titles: " + JSON.stringify(recipe.titles).replace(/","/g, "', '").replace('["', "['").replace('"]', "']") + ' },');
process.exit(failed ? 1 : 0);
