// One-tap Instagram (CEO 2026-12-02, via R&E): Find IG copies the name and opens Instagram search in the same tap;
// COPY + OPEN DM copies the DM text and opens the DM in the same tap when the copy-time recheck is already clear.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const html = readFileSync(new URL('../pw-enrichment.html', import.meta.url), 'utf8');
const between = (a, b) => html.slice(html.indexOf(a), html.indexOf(b, html.indexOf(a)));

test('Find IG: the name is copied and Instagram search opens inside the tap; no handle box on return (CEO 2026-12-14)', () => {
  const f = between('function findSocial(', 'function quickAction(btn){');
  assert.ok(f.length > 50);
  assert.ok(f.indexOf('copyNow(a.name') < f.indexOf('openLink('), 'copy is called first, synchronously, then the open');
  assert.match(f, /instagram\.com\/explore\/search\/keyword\/\?q=/);
  assert.match(f, /visibilitychange/); assert.doesNotMatch(html, /Instagram handle for/);
  assert.match(f, /if\(!promptText\)return;/);
  assert.match(html, /function findIg\(a\)\{findSocial\([^)]*\),'Name copied',null,'instagram'\)\}/);
  assert.match(html, /data-q="ig-add"[^>]*>'\+IG_ICON\+'<span>Find IG<\/span>/);
});

test('copyNow: writeText first, hidden textarea + execCommand fallback, a short toast', () => {
  const c = between('function copyNow(text,label){', 'function toast(msg){');
  assert.ok(c.indexOf('navigator.clipboard.writeText(text)') > 0 && c.indexOf("execCommand('copy')") > 0);
  assert.match(c, /toast\(ok\?/);
  assert.match(html, /function toast\(msg\)/);
});

test('COPY + OPEN DM: one button; a fresh clear recheck copies and opens in the tap; otherwise the safe order with a second OPEN DM tap', () => {
  assert.match(html, /id="dmCopy" type="button">COPY \+ OPEN DM</);
  assert.doesNotMatch(html, /id="dmOpenIg"/);
  const h = between("$('dmCopy').addEventListener", "$('dFwToggle').addEventListener");
  assert.ok(h.indexOf('copyNow(text') > 0 && h.indexOf('copyNow(text') < h.indexOf('openDmThread();\n      done(true,true)'), 'copy, then open, in the same tap');
  assert.match(h, /dmPre\.o\.held===false/); assert.match(h, /data-next/);
  // The held-clipboard protection from 2026-11-28 is intact on the slow path.
  assert.match(h, /o\.held\?heldNote\(o\.why\):o\.text/); assert.match(h, /new ClipboardItem\(/);
  assert.match(html, /function preflightDm\(a\)/); assert.match(html, /preflightDm\(a\);/);
  assert.match(html, /ig\.me\/m\//);
  const bit = html.slice(html.indexOf('function findIg('), html.indexOf('function findIg(') + 3000) + h;
  assert.doesNotMatch(bit, /—/);
});

test('Find Snap: same one tap as Find IG: the name is copied and Snapchat opens inside the tap; the handle box follows on return (CEO 2026-12-02)', () => {
  const f = between('function findSocial(', 'function quickAction(btn){');
  assert.ok(f.indexOf('copyNow(a.name') < f.indexOf('openLink(url)'), 'copy first, synchronously, then the open');
  assert.match(f, /visibilitychange/);
  assert.match(f, /function findSnap\(a\)\{findSocial\(a,'snapchat:\/\/'/);
  assert.match(f, /prompt\('Snapchat for '\+a\.name\+' \(staff only\)'|'Snapchat for '\+a\.name\+' \(staff only\)','snapchat'/);
  assert.match(html, /if\(q==='snap-add'\)\{findSnap\(a\);return\}/);
  assert.match(html, /data-q="snap-add"[^>]*>'\+SNAP_ICON\+'<span>Find Snap<\/span>/);
  assert.match(html, /function findIg\(a\)\{findSocial\(a,'https:\/\/www\.instagram\.com\/explore\/search\/keyword\/\?q='/);
});
