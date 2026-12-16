// CEO 2026-12-16: "All of these that are just claimed don't open the IG dm". A claimed Selected athlete's
// COPY + OPEN DM must never wait on, or be blocked by, the site's class offer DM. Loading, held or failed
// falls back to the claimed Selected DM; a real class offer still wins when the site returns one.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { render } from '../js/pw-claim-profile.mjs';

const html = readFileSync(new URL('../pw-enrichment.html', import.meta.url), 'utf8');
const fn = (name) => {
  const m = new RegExp(`function ${name}\\(a\\)\\{[\\s\\S]*?\\n  \\}`).exec(html);
  assert.ok(m, name);
  return m[0];
};
const lib = new Function('holdText', 'renderClaimProfile', `var dmStyle='standard';var dmTone='content';
function classInviteLink(){return ''}function shortDay(iso){return iso?String(iso).slice(5,10):''}
function selectedAny(){return false}function selectedSent(){return false}function selectedOld(){return false}function oldSelNote(){return ''}
function selectedClaimedDm(a){return 'Hi '+a.name.split(' ')[0]+'! Selected claimed DM'}
${fn('seqOf')}\n${fn('modeOf')}\n${fn('memberHeld')}\n${fn('memberText')}\n${fn('dmFor')}\nreturn { modeOf, dmFor };`)((r) => 'HOLD ' + (r || []).join(','), render);

const claimed = { contact_hold: false, offer_refused: false, claim_reply_checked: true, claimed: true, selected_applicant: true,
  id: '00000000-0000-4000-8000-000000000002', sport: 'volleyball', name: 'Sophia Owens', grad_year: 2030, ig_handle: 'sophia' };

test('claimed Selected athlete: the DM opens while the class offer is still loading', () => {
  assert.equal(lib.modeOf(claimed), 'selected_claimed');
  const dm = lib.dmFor(claimed);
  assert.equal(dm.ok, true);
  assert.match(dm.text, /Selected claimed DM/);
});

test('claimed Selected athlete: a held or failed class offer falls back, it never disables the button', () => {
  for (const _sales of [{ held: 'No membership is on sale right now, so there is no sales DM.' }, { held: 'Not claimed yet' }, { error: 'The sales DM could not be loaded.' }]) {
    const dm = lib.dmFor({ ...claimed, _sales });
    assert.equal(dm.ok, true, JSON.stringify(_sales));
    assert.match(dm.text, /Selected claimed DM/);
  }
});

test('claimed Selected athlete: the class offer DM is used when the site returns one', () => {
  const dm = lib.dmFor({ ...claimed, _sales: { message: 'Hi Sophia! Thanks for claiming your profile. Offer' } });
  assert.equal(dm.ok, true);
  assert.equal(dm.classOffer, true);
});
