// CEO 2026-12-11: (1) Snapchat search gets the name with no space ('AriannaCornwell'); Instagram and every other
// copy keep the spaced name. (2) HAS SNAP chip next to HAS IG, run on the server (has_snapchat), read-only.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const html = fs.readFileSync(new URL('../pw-enrichment.html', import.meta.url), 'utf8');

test('Find Snap copies the name with no space; Find IG keeps the spaced name', () => {
  assert.match(html, /function snapSearchName\(name\)\{return String\(name\|\|''\)\.replace\(\/\\s\+\/g,''\)\}/);
  assert.match(html, /function findSnap\(a\)\{findSocial\(a,'snapchat:\/\/','Name copied','Snapchat for '\+a\.name\+' \(staff only\)','snapchat',snapSearchName\(a\.name\)\)\}/);
  assert.match(html, /function findIg\(a\)\{findSocial\(a,'https:\/\/www\.instagram\.com\/explore\/search\/keyword\/\?q='\+encodeURIComponent\(a\.name\),'Name copied','Instagram handle for '\+a\.name,'instagram'\)\}/);
  assert.match(html, /copyNow\(copyText==null\?a\.name:copyText,toast_\)/);
});

test('the no-space rule gives AriannaCornwell', () => {
  const m = html.match(/function snapSearchName\(name\)\{[^}]*\}/)[0];
  const fn = new Function(m + '; return snapSearchName;')();
  assert.equal(fn('Arianna Cornwell'), 'AriannaCornwell');
  assert.equal(fn('  Mary  Jo Smith '), 'MaryJoSmith');
  assert.equal(fn(null), '');
});

test('HAS SNAP chip sits next to HAS IG and sends has_snapchat to the server with the other filters', () => {
  assert.match(html, /id="igToggle"[^>]*><span class="dot"><\/span>HAS IG<\/button>\s*<button class="fwToggle" id="snapToggle"[^>]*><span class="dot"><\/span>HAS SNAP<\/button>/);
  assert.match(html, /\+\(hasSnapOn\?'&has_snapchat=1':''\)/);
  assert.match(html, /\+hasIgOn\+' '\+hasSnapOn\+' '\+hasCommittedOn/, 'part of the search key');
  assert.match(html, /!hasIgOn&&!hasSnapOn&&!hasCommittedOn/, 'a filter alone starts a browse');
  assert.match(html, /snapToggle\.addEventListener\('click'/);
});

test('HAS SNAP writes nothing: the toggle handler only re-runs the search', () => {
  const h = html.match(/snapToggle\.addEventListener\('click',function\(\)\{[\s\S]*?\n  \}\);/)[0];
  assert.doesNotMatch(h, /postJSON|fetch\(|API_SOCIALS/);
});
