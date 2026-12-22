// CEO 2026-12-22: the athlete list should keep loading the next 100 as you scroll, not need ~30 taps.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../pw-enrichment.html', import.meta.url), 'utf8');

test('scroll watcher loads the next page near the end of the list', () => {
  assert.match(html, /new IntersectionObserver\(/);
  assert.match(html, /rootMargin:'0px 0px 1200px 0px'/);
  assert.match(html, /isIntersecting&&!autoPaused&&hasMore&&!loadingMore&&!moreBtn\.hidden\)loadMoreAthletes\(\)/);
});

test('a failed load pauses auto-loading until the next tap, and the button stays as fallback', () => {
  assert.match(html, /\.catch\(function\(\)\{\s*autoPaused=true;\s*moreBtn\.textContent='COULDN’T LOAD MORE\. TAP TO RETRY'/);
  assert.match(html, /function loadMoreAthletes\(\)\{\s*if\(loadingMore\|\|!hasMore\)return;\s*autoPaused=false;/);
  assert.match(html, /id="moreBtn"[^>]*>LOAD NEXT 100</);
});

test('each new page re-arms the watcher and the script still parses', () => {
  assert.match(html, /\.then\(function\(\)\{loadingMore=false;moreBtn\.disabled=false;watchMore\(\)\}\)/);
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
  for (const s of scripts) new Function(s);
});
