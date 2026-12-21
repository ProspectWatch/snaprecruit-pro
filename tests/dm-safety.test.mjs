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

test('the claim DM opens with the approved personal line when the profile has one, else the old opener', async () => {
  const m = await import('../js/pw-claim-profile.mjs');
  const ctx = { athleteFirst: 'Ava', gradYear: 2030, sport: 'volleyball', athleteId: '1d60f01c-7785-4ddc-8493-f3d0021ab83a', eligibilityChecked: true, suppressionChecked: true, profileUnclaimed: true };
  const withLine = m.render({ ...ctx, personalLine: "I saw you're a Class of 2030 setter at Lincoln." }, { channel: 'dm', variant: 'general' }).body;
  assert.match(withLine, /Prospect Watch\. I saw you're a Class of 2030 setter at Lincoln\. I'd like to invite you/);
  assert.doesNotMatch(withLine, /enjoyed checking out/);
  assert.match(m.render(ctx, { channel: 'dm', variant: 'general' }).body, /enjoyed checking out your content/);
  assert.match(m.render({ ...ctx, personalLine: 'see https://x.com.' }, { channel: 'dm', variant: 'general' }).body, /enjoyed checking out/, 'a line with a link is refused');
  assert.match(m.render({ ...ctx, personalLine: "I saw you're a setter." }, { channel: 'dm', variant: 'general', tone: 'basic' }).body, /Prospect Watch\. I'd like/, 'BASIC stays basic');
  const html = (await import('node:fs')).readFileSync(new URL('../pw-enrichment.html', import.meta.url), 'utf8');
  assert.match(html, /personalLine:a\.personal_line&&a\.personal_line\.athlete/);
});
