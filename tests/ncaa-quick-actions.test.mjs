// CEO 2026-12-11: the NCAA Athletes list gets the same quick buttons as PW Enrichment. Handle on file: open that
// profile. No handle: Find IG (copy name, open Instagram search) and Find Snap (copy name with no space, open Snapchat).
// Copy and open only: nothing here writes to an athlete.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const html = fs.readFileSync(new URL('../athletes.html', import.meta.url), 'utf8');

test('every row carries the quick bar outside the row button', () => {
  assert.match(html, /'<div class="acardWrap"><button type="button" class="acard"/);
  assert.match(html, /\+quickActions\(a,startIdx\+i\)\+'<\/div>';/);
  assert.match(html, /\.qbtn\{[^}]*min-height:44px/);
  assert.match(html, /var qb=e\.target\.closest\('\.qbtn'\);\n\s+if\(qb\)\{e\.preventDefault\(\);quickAction\(qb\);return\}/);
});

test('handle on file opens the profile; no handle shows Find IG and Find Snap', () => {
  assert.match(html, /<span>Find IG<\/span>/);
  assert.match(html, /<span>Find Snap<\/span>/);
  assert.match(html, /if\(qk==='ig'\)\{openLink\('https:\/\/www\.instagram\.com\/'\+encodeURIComponent\(socialHandle\(a,'instagram'\)\)/);
  assert.match(html, /openLink\('https:\/\/www\.snapchat\.com\/add\/'\+encodeURIComponent\(h\)\)/);
});

test('Instagram name copy stays spaced; Snapchat name copy has no space', () => {
  assert.match(html, /findSocial\('https:\/\/www\.instagram\.com\/explore\/search\/keyword\/\?q='\+encodeURIComponent\(name\),name\)/);
  assert.match(html, /findSocial\('snapchat:\/\/',snapSearchName\(name\)\)/);
  const fn = new Function(html.match(/function snapSearchName\(name\)\{[^}]*\}/)[0] + '; return snapSearchName;')();
  assert.equal(fn('Arianna Cornwell'), 'AriannaCornwell');
});

test('the quick buttons write nothing to the athlete', () => {
  const block = html.match(/function quickActions\(a,i\)[\s\S]*?list\.addEventListener\('click'/)[0];
  assert.doesNotMatch(block, /postSocials|fetch\(|stampSearched|applySaved|method:/);
});

test('HAS SNAP chip sits next to HAS IG and sends has_snapchat=1 to the server query, read only', () => {
  assert.match(html, /id="igToggle"[^>]*><span class="dot"><\/span>HAS IG ONLY<\/button>\s*<button class="photoToggle" id="snapToggle"[^>]*><span class="dot"><\/span>HAS SNAP<\/button>/);
  assert.match(html, /\+\(hasSnapOn\?'&has_snapchat=1':''\)/);
  assert.match(html, /\+hasIgOn\+' '\+hasSnapOn\+' '/, 'part of the search key');
  const h = html.match(/snapToggle\.addEventListener\('click',function\(\)\{[\s\S]*?\n  \}\);/)[0];
  assert.doesNotMatch(h, /postSocials|fetch\(|method:/);
});
