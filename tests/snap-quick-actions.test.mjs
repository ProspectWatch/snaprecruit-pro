// CEO, Dec 1 2026: Snapchat from the bulk scan is saved as a staff-only field and visible in MainStage, with click to
// open; the PW Enrichment list gets quick actions on each row (IG opens Instagram; Snapchat opens Snapchat, adds
// one, or confirms a bulk-scan suggestion) without opening the profile.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../pw-enrichment.html', import.meta.url), 'utf8');

test('every list row carries the quick-action bar, outside the row button (no nested buttons)', () => {
  assert.match(html, /'<div class="acardWrap"><button type="button" class="acard"/);
  assert.match(html, /\+'<\/button>'\n\s+\+quickActions\(a,startIdx\+i\)\+'<\/div>';/);
  assert.match(html, /var qb=e\.target\.closest\('\.qbtn'\);\n\s+if\(qb\)\{e\.preventDefault\(\);quickAction\(qb\);return\}/);
  assert.match(html, /\.qbtn\{[^}]*min-height:44px/, '44px tap targets');
});

test('Instagram: opens the profile, or adds one (a name mismatch goes to the profile, never confirmed from the list)', () => {
  assert.match(html, /if\(q==='ig'\)\{openLink\('https:\/\/www\.instagram\.com\/'\+encodeURIComponent\(displayHandle\(a\.ig_handle,'instagram'\)\)\+'\/'\)/);
  assert.match(html, /if\(q==='ig-add'\)/);
  assert.equal((html.match(/name_mismatch_ok:true/g) || []).length, 1);
});

test('Snapchat: opens with the handle copied, adds one, or confirms / dismisses a bulk-scan suggestion', () => {
  assert.match(html, /if\(q==='snap'\)\{[\s\S]{0,200}navigator\.clipboard\.writeText\(h\)[\s\S]{0,120}openLink\('https:\/\/www\.snapchat\.com\/add\/'\+encodeURIComponent\(h\)\)/);
  assert.match(html, /if\(q==='snap-add'\)/);
  assert.match(html, /var sug=\(!snap&&a\.snap_suggest&&a\.snap_suggest\[0\]\)\?a\.snap_suggest\[0\]\.handle:''/);
  assert.match(html, /postJSON\(API_SOCIALS,\{id:a\.id,snap_dismiss:s0\}\)/);
});

test('single-athlete scan: a Snapchat read from the screenshot is saved at once when none is on file', () => {
  assert.match(html, /var autoSnap=snap&&!String\(a\.snap_handle\|\|''\)\.trim\(\)\?snap:'';/);
  assert.match(html, /postJSON\(API_SOCIALS,\{id:a\.id,snapchat:autoSnap\}\)/);
  assert.match(html, /Snapchat saved from the screenshot: /);
  assert.match(html, /id="scSave" type="button">SAVE SNAPCHAT/, 'a different Snapchat already on file still asks');
});

test('no em dash added', () => {
  const added = html.slice(html.indexOf('function quickActions'), html.indexOf('list.addEventListener(\'click\''));
  assert.doesNotMatch(added, /—/);
});
