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
  assert.match(html, /dmPace\.level==='over'&&!paceOkToday\(\)\)\{if\(!window\.confirm\('Daily DM limit reached/);
  assert.match(html, /return;paceOkSet\(\)\}/);
  assert.match(html, /localStorage\.getItem\('pw_dm_pace_ok'\)===paceDay\(\)/);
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

test('NO LINK first DM (CEO 2026-12-21): no URL, link in bio or reply, class program named', async () => {
  const m = await import('../js/pw-claim-profile.mjs');
  const ctx = { athleteFirst: 'Ava', gradYear: 2030, sport: 'volleyball', athleteId: '1d60f01c-7785-4ddc-8493-f3d0021ab83a', eligibilityChecked: true, suppressionChecked: true, profileUnclaimed: true, personalLine: "I saw you're a Class of 2030 setter at Lincoln." };
  const r = m.render(ctx, { channel: 'dm', variant: 'general', tone: 'nolink' });
  assert.equal(r.ok, true);
  assert.equal(r.body, "Hey Ava! It's Stuart from Prospect Watch. I saw you're a Class of 2030 setter at Lincoln. We've set up a free Class of 2030 volleyball profile for you. Tap the link in our bio to claim it and be considered for PW Verified Next, or reply here and I'll send you the link.\n\nStuart Brown\nProspect Watch\nCo-Founder");
  assert.doesNotMatch(r.body, /https?:|www\./);
  assert.match(m.render({ ...ctx, gradYear: 2027, personalLine: null }, { channel: 'dm', variant: 'general', tone: 'nolink' }).body, /Class of 2027 volleyball profile for you\. Tap the link in our bio to claim it and be considered for PW Verified Primetime,/);
  assert.equal(m.render(ctx, { channel: 'dm', variant: 'followup', tone: 'nolink', priorClaimMessageSent: true, followupCount: 0 }).ok, false, 'first DM only');
  const html = (await import('node:fs')).readFileSync(new URL('../pw-enrichment.html', import.meta.url), 'utf8');
  assert.match(html, /data-tone="nolink">NO LINK</);
});
