// CEO 2026-11-28: a held athlete must never leave the previous athlete's DM on the clipboard.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const html = readFileSync(new URL('../pw-enrichment.html', import.meta.url), 'utf8');
const start = html.indexOf("$('dmCopy').addEventListener");
const end = html.indexOf("$('dFwToggle').addEventListener");
const handler = html.slice(start, end);
test('Copy DM always overwrites the clipboard, with a DO NOT SEND note when held', () => {
  assert.ok(start > 0 && end > start);
  assert.match(handler, /function heldNote\(why\)\{return 'DO NOT SEND\./);
  assert.match(handler, /o\.held\?heldNote\(o\.why\):o\.text/);
  assert.match(handler, /new ClipboardItem\(/);
  assert.doesNotMatch(handler, /btn\.textContent='HELD';return;\s*\}\s*\/\/ Copy-time member/);
});
