// CEO 2026-12-16: "All of these that are just claimed don't open the IG dm". A claimed Selected athlete's
// COPY + OPEN DM must never wait on, or be blocked by, the site's class offer DM. Loading, held or failed
// falls back to the claimed Selected DM; a real class offer still wins when the site returns one.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { render } from '../js/pw-claim-profile.mjs';
import { classClaimedDm } from '../js/pw-founding-dm.mjs';

const html = readFileSync(new URL('../pw-enrichment.html', import.meta.url), 'utf8');
const fn = (name) => {
  const m = new RegExp(`function ${name}\\(a\\)\\{[\\s\\S]*?\\n  \\}`).exec(html);
  assert.ok(m, name);
  return m[0];
};
const build = (cc) => new Function('holdText', 'renderClaimProfile', 'classClaimedDm', `var dmStyle='standard';var dmTone='content';
function classInviteLink(){return ''}function shortDay(iso){return iso?String(iso).slice(5,10):''}
function selectedAny(){return false}function selectedSent(){return false}function selectedOld(){return false}function oldSelNote(){return ''}
function selectedClaimedDm(a){return 'Hi '+a.name.split(' ')[0]+'! Selected claimed DM'}
${fn('seqOf')}\n${fn('modeOf')}\n${fn('memberHeld')}\n${fn('memberText')}\n${fn('dmFor')}\nreturn { modeOf, dmFor };`)((r) => 'HOLD ' + (r || []).join(','), render, cc);
const noClass = build(() => '');
const lib = build(classClaimedDm);

const claimed = { contact_hold: false, offer_refused: false, claim_reply_checked: true, claimed: true, selected_applicant: true,
  id: '00000000-0000-4000-8000-000000000002', sport: 'volleyball', name: 'Sophia Owens', grad_year: 2030, ig_handle: 'sophia' };

test('claimed Selected athlete: the DM opens while the class offer is still loading', () => {
  assert.equal(lib.modeOf(claimed), 'selected_claimed');
  const dm = noClass.dmFor(claimed);
  assert.equal(dm.ok, true);
  assert.match(dm.text, /Selected claimed DM/);
});

test('claimed Selected athlete: a held or failed class offer falls back, it never disables the button', () => {
  for (const _sales of [{ held: 'No membership is on sale right now, so there is no sales DM.' }, { held: 'Not claimed yet' }, { error: 'The sales DM could not be loaded.' }, { held: 'Not sent: membership could not be checked right now. Try again in a minute.' }]) {
    const dm = noClass.dmFor({ ...claimed, _sales });
    assert.equal(dm.ok, true, JSON.stringify(_sales));
    assert.match(dm.text, /Selected claimed DM/);
    const cls = lib.dmFor({ ...claimed, _sales });
    assert.equal(cls.ok, true);
    assert.equal(cls.classOffer, true);
    assert.match(cls.text, /PW Verified Next, our membership for the Class of 2030/);
  }
});

test('claimed Selected athlete: the class offer DM is used when the site returns one', () => {
  const dm = lib.dmFor({ ...claimed, _sales: { message: 'Hey Sophia!\n\nWe have had a chance to review your profile and would like to offer you the opportunity to join PW Verified Next' } });
  assert.equal(dm.ok, true);
  assert.equal(dm.classOffer, true);
});

test('the app-built class offer DM is word for word the site copy (lib/classOfferDm.js claimedOffer)', () => {
  const t = classClaimedDm({ name: 'Sophia Owens', grad_year: 2030, sport: 'volleyball', id: 'abcdef01-2345-4678-89ab-cdef01234567' });
  assert.equal(t, [
    "Hey Sophia!",
    "We have had a chance to review your profile and would like to offer you the opportunity to join PW Verified Next, our membership for the Class of 2030. Division I coaches can start contacting you on June 15, 2028. Freshman year is the time to explore and build the right habits.",
    'When you join, our staff reviews your film, academics and athletic info, and your public profile shows "Reviewed by Prospect Watch."',
    'Your personal invitation:\nhttps://verified.prospect-watch.com/s/abcdef0123',
    'Stuart Brown\nProspect Watch\nCo-Founder',
  ].join('\n\n'));
  assert.ok(!/\u2014|\$|code/i.test(t), 'no em dash, price or code');
  assert.equal(classClaimedDm({ name: 'A B', grad_year: 2028, sport: 'volleyball', id: 'abcdef01-2345-4678-89ab-cdef01234567' }, { primetime: false }), '');
  assert.match(classClaimedDm({ name: 'A B', grad_year: 2028, sport: 'volleyball', id: 'abcdef01-2345-4678-89ab-cdef01234567' }, { primetime: true }), /PW Verified Primetime, our membership for the Class of 2028/);
  assert.equal(classClaimedDm({ name: 'A B', grad_year: 2030, sport: 'softball', id: 'abcdef01-2345-4678-89ab-cdef01234567' }), '');
});

test('a member hold from the site still blocks, even with the app-built class offer', () => {
  for (const held of ['Not sent: already a current member (matched on profile). The Founding offer is never sent to a current member.', 'Already a member: no sales DM.', 'Something new the site holds for']) {
    assert.equal(lib.dmFor({ ...claimed, _sales: { held } }).ok, false, held);
    assert.equal(noClass.dmFor({ ...claimed, _sales: { held } }).ok, false, held);
  }
});
test('opt-outs and contact holds never reach the DM', () => {
  assert.equal(lib.dmFor({ ...claimed, contact_hold: true, contact_hold_reasons: ['do not contact'] }).ok, false);
  assert.equal(lib.dmFor({ ...claimed, offer_refused: true }).ok, false);
});
