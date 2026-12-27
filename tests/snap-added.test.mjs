// CEO 2026-12-27: a "Mark added" tap records that her Snapchat was added to our Snapchat account, so the list stops offering her.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const html = readFileSync(new URL('../pw-enrichment.html', import.meta.url), 'utf8');

test('the list card has a Mark added button next to her Snapchat, and Undo once marked', () => {
  assert.match(html, /data-q="snap-mark"/);
  assert.match(html, /'Undo':'Mark added'/);
  assert.match(html, /\.qbtn\.mark\{[^}]*flex:0 0 auto/);
});
test('the tap posts snap_added to the socials route and stores the mark on the row', () => {
  assert.match(html, /if\(q==='snap-mark'\)\{/);
  assert.match(html, /postJSON\(API_SOCIALS,\{id:a\.id,snap_added:on\}\)/);
  assert.match(html, /a\.snap_added=on\?/);
});
test('a marked athlete shows Snap added on the card pill', () => {
  assert.match(html, /a\.snap_handle&&a\.snap_added\?'<span class="apill done mut">✓ Snap added<\/span>'/);
});
