import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';
import { buildDemo } from '../tools/build-demo.mjs';

const page = buildDemo();
const script = page.match(/<script>([\s\S]*?)<\/script>/)[1];

test('Replay has a valid script hash and no installer, USB or remote data access', () => {
  new Script(script);
  const digest = createHash('sha256').update(script).digest('base64');
  assert.ok(page.includes("script-src 'sha256-"+digest+"'"));
  assert.ok(page.includes("connect-src 'none'"));
  assert.ok(!/navigator\.(hid|usb)|requestDevice|sendReport|sendFeatureReport|Install-ETHER|\bfetch\(/.test(page));
});

test('The built-in recording and alert example match the published samples', () => {
  const data = JSON.parse(script.match(/^const demos=(.+);$/m)[1]);
  assert.equal(data.length, 2);
  ['first-session','step-change'].forEach((name, index) => {
    const file = readFileSync(new URL('../examples/'+name+'.csv',import.meta.url),'utf8');
    assert.equal(data[index], file.replace(/\r\n?/g,'\n'));
  });
  assert.ok(script.includes('Synthetic alert') && script.includes('Real recording'));
});

test('The public replay links directly to the project repository', () => {
  assert.ok(page.includes('href="https://github.com/jimiplouffe/ether" id="demoSource"'));
});
