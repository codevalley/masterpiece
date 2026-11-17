// Prompt building for `npm run art`; never calls the image API (dry run, no key).
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';

const run = (...args) => spawnSync(process.execPath, ['scripts/make-art.mjs', ...args], {
  encoding: 'utf8', env: {...process.env, OPENAI_API_KEY: ''}
});

test('dry run prints one prompt per style without a key', () => {
  const r = run('crunchyroll', '--dry-run');
  assert.equal(r.status, 0, r.stderr);
  const prompts = r.stdout.split('\n').filter(l => l.startsWith('PROMPT '));
  assert.equal(prompts.length, 4);
  for (const [style, words] of [['watercolour', 'wet-in-wet'], ['gouache', 'flat matte gouache'], ['impressionist', 'impressionist plein-air'], ['japanese', 'Japanese pop illustration']]) {
    const p = prompts.find(l => l.startsWith('PROMPT ' + style + ' '));
    assert.ok(p, style);
    assert.match(p, /about 8-15% of the canvas width/);
    assert.match(p, /recognisable as Crunchyroll/);
    assert.match(p, /small, discovered detail/);
    assert.ok(p.includes(words), style + ' style sentence');
  }
  assert.doesNotMatch(r.stdout + r.stderr, /Bearer/);
});

test('a real run without a key stops before any request and names only the variable', () => {
  const r = run('crunchyroll', '--only', 'gouache', '--force');
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /OPENAI_API_KEY missing/);
});

test('an unknown recipe or style is refused', () => {
  assert.notEqual(run('no-such-app', '--dry-run').status, 0);
  assert.notEqual(run('crunchyroll', '--only', 'cubist', '--dry-run').status, 0);
});

test('a network failure names the style, exits non-zero and never prints the key', () => {
  const r = spawnSync(process.execPath, ['scripts/make-art.mjs', 'crunchyroll', '--only', 'gouache', '--force'], {
    encoding: 'utf8', env: {...process.env, OPENAI_API_KEY: 'sk-test-not-a-real-key-1234', OPENAI_BASE_URL: 'http://127.0.0.1:9'}
  });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /gouache: failed/);
  assert.doesNotMatch(r.stdout + r.stderr, /sk-test|1234|Bearer/);
});

test('thumbnail dry run plans one 256x134 thumbnail per painting', () => {
  const r = spawnSync(process.execPath, ['scripts/make-thumbs.mjs', 'netflix', '--dry-run'], {encoding: 'utf8'});
  assert.equal(r.status, 0, r.stderr);
  const lines = r.stdout.split('\n').filter(l => l.startsWith('THUMB '));
  assert.deepEqual(lines.map(l => l.split(' ')[1]).sort(), ['gouache', 'impressionist', 'japanese', 'watercolour']);
  assert.ok(lines.every(l => /app\/assets\/gallery\/thumbs\/netflix-[a-z]+\.jpg$/.test(l)));
});
