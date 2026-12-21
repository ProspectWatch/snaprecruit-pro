// DM safety (CEO 2026-12-21): the stop list reasons and the daily pace on the DM card.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const html = fs.readFileSync(new URL('../pw-enrichment.html', import.meta.url), 'utf8');

test('Can\'t DM offers the stop list reasons', () => {
  assert.match(html, /\['asked_to_stop','Asked us to stop'\]/);
  assert.match(html, /\['blocked_us','Blocked or reported us'\]/);
});

test('the DM card shows today\'s pace and asks before copying at the limit', () => {
  assert.match(html, /id="dmPace"/);
  assert.match(html, /postJSON\(API_OFFER,\{kind:'pace'\}\)/);
  assert.match(html, /dmPace\.level==='over'&&!window\.confirm\('Daily DM limit reached/);
  assert.ok((html.match(/takePace\(r\)/g) || []).length >= 3, 'every send record refreshes the pace');
});
