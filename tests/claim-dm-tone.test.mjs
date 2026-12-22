// CEO 2026-12-15: Content DM (first outreach, unchanged) and Basic (no "I enjoyed checking out your content"), with a toggle.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { render } from '../js/pw-claim-profile.mjs';

const html = readFileSync(new URL('../pw-enrichment.html', import.meta.url), 'utf8');
const base = { athleteFirst: 'Cecily', gradYear: 2028, sport: 'volleyball', gender: 'F', athleteId: '00000000-0000-4000-8000-000000000001', eligibilityChecked: true, suppressionChecked: true, profileUnclaimed: true };

test('content tone is the default and keeps the existing wording', () => {
  const d = render(base, { channel: 'dm' }), c = render(base, { channel: 'dm', tone: 'content' });
  assert.equal(d.body, c.body);
  assert.match(d.body, /It's Stuart from Prospect Watch\. I enjoyed checking out your content and would like to invite you to claim your free Prospect Watch Class of 2028 volleyball profile:/);
});
test('basic tone says only that Stuart would like to invite them to claim the profile', () => {
  const b = render(base, { channel: 'dm', tone: 'basic' });
  assert.match(b.body, /It's Stuart from Prospect Watch\. I'd like to invite you to claim your free Prospect Watch Class of 2028 volleyball profile:/);
  assert.doesNotMatch(b.body, /enjoyed|content/);
  const p = render(base, { channel: 'dm', audience: 'guardian', tone: 'basic' });
  assert.match(p.body, /I'd like to invite your family to claim Cecily's free/);
  assert.equal(render(base, { channel: 'dm', tone: 'bogus' }).ok, false);
});
test('the sheet has a Content DM / Basic toggle that feeds the renderer and resets per athlete', () => {
  assert.match(html, /id="dmToneRow"[\s\S]*?data-tone="content">CONTENT DM[\s\S]*?data-tone="basic">BASIC/);
  assert.match(html, /variant:m==='followup'\?'followup':'general',tone:m==='followup'\?'content':dmTone/);
  assert.match(html, /dmStyle='standard';dmTone='nolink';/);
  assert.match(html, /\$\('dmToneRow'\)\.hidden=dm\.selected\|\|dm\.commit\|\|m!=='dm1'/);
});

test('second claim DM is the class offer plus the claim, linking the personal invitation', () => {
  const link = 'https://verified.prospect-watch.com/c/0000000000';
  const ctx = { ...base, gradYear: 2030, priorClaimMessageSent: true, followupCount: 0, inviteUrl: link };
  const r = render(ctx, { channel: 'dm', variant: 'followup' });
  assert.ok(r.ok);
  assert.match(r.body, /^Hey Cecily! Your free Class of 2030 profile is ready to claim, and you've been invited to Freshman Foundation, our program for the Class of 2030\./);
  assert.ok(r.body.includes(`personal invitation:\n${link}`));
  assert.doesNotMatch(r.body, /Founding|\$/);
  assert.match(render({ ...ctx, inviteUrl: undefined }, { channel: 'dm', variant: 'followup' }).body, /Just following up/);
  assert.match(html, /ctx\.inviteUrl=classInviteLink\(a\.id\)/);
});

test('follow-up DMs do not repeat "It\'s Stuart from Prospect Watch" (CEO 2026-12-21); the first DM still does', async () => {
  const m = await import('../js/pw-claim-profile.mjs');
  const ctx = { athleteFirst: 'Ava', gradYear: 2030, sport: 'volleyball', athleteId: '1d60f01c-7785-4ddc-8493-f3d0021ab83a', eligibilityChecked: true, suppressionChecked: true, profileUnclaimed: true, priorClaimMessageSent: true, followupCount: 0 };
  const fu = m.render(ctx, { channel: 'dm', variant: 'followup' }).body;
  assert.match(fu, /^Hey Ava!\n\nJust following up/);
  assert.doesNotMatch(fu, /It's Stuart|it's Stuart/);
  assert.doesNotMatch(m.render({ ...ctx, inviteUrl: 'https://verified.prospect-watch.com/invite?x=1' }, { channel: 'dm', variant: 'followup' }).body, /it's Stuart/i);
  assert.match(m.render(ctx, { channel: 'dm', variant: 'general' }).body, /^Hey Ava! It's Stuart from Prospect Watch\./);
  assert.match(fu, /Stuart Brown\nProspect Watch\nCo-Founder$/);
});

test('first claim DM opens on NO LINK by default; follow-ups never use it (CEO 2026-12-22)', () => {
  const html2 = readFileSync(new URL('../pw-enrichment.html', import.meta.url), 'utf8');
  assert.match(html2, /var dmTone='nolink';/);
  assert.match(html2, /tone:m==='followup'\?'content':dmTone/);
});
