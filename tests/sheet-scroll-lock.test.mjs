// CEO 2026-12-18 (screen recording): after MARK FOLLOW-UP SENT and close, the list landed on a different athlete and the
// next profile opened partway down. iOS Safari ignores overflow:hidden, so the page is pinned with position:fixed at its
// saved offset while a profile is open and put back on close; a profile always opens at its top.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const html = readFileSync(new URL('../pw-enrichment.html', import.meta.url), 'utf8');
test('an open profile pins the page in place (iOS-safe), not overflow:hidden alone', () => {
  assert.match(html, /html\.sheetOpen body\{position:fixed;left:0;right:0;width:100%\}/);
  assert.match(html, /function lockPage\(on\)\{/);
  assert.match(html, /lockY=window\.scrollY\|\|window\.pageYOffset\|\|0;document\.body\.style\.top=\(-lockY\)\+'px'/);
  assert.match(html, /document\.body\.style\.top='';window\.scrollTo\(0,lockY\)/);
  assert.match(html, /lockPage\(!\$\('detailScrim'\)\.hidden\)/);
});
test('rebuilding the list keeps the scroll position, using the pinned offset while a profile is open', () => {
  const s = html.slice(html.indexOf('function rerenderList(){'), html.indexOf('var lockY=0;'));
  assert.match(s, /var y=pageY\(\);/);
  assert.match(s, /if\(!pageLocked\(\)\)window\.scrollTo\(0,y\);/);
});
test('a profile opens at its top', () => {
  assert.match(html, /sheet\.scrollTop=0;\s*requestAnimationFrame\(function\(\)\{sheet\.scrollTop=0;requestAnimationFrame\(function\(\)\{sheet\.scrollTop=0\}\)\}\);/);
});
