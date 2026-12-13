import test from 'node:test';
import assert from 'node:assert/strict';
import { buildClaimDmDetailed, DM_MAX_CHARS } from '../js/pw-founding-dm.mjs';
const base = { id: '0a1b2c3d-1111-2222-3333-444455556666', name: 'Jane Doe', sport: 'volleyball', grad_year: 2029, state: 'TX', contact_hold: false };
// CEO 2026-12-13 ("IG Dm version", pop-up "Use corrected DM"): one Selected DM, released features only, price and code, no 72-hour line.
test('applicant gets the SELECTED DM: CEO 2026-12-13 wording, under the cap, short link, no em dash', () => {
  const r = buildClaimDmDetailed({ ...base, selected_applicant: true });
  assert.equal(r.variant, 'SELECTED_STATE');
  assert.match(r.text, /^Hey Jane! It's Stuart from Prospect Watch\. You've been selected for PW Verified\./);
  assert.match(r.text, /Activate your membership with SELECTED50 to save \$50\. Your first year is \$149 USD, then \$199 USD annually, plus tax\. This offer is for a limited time\./);
  assert.match(r.text, /Open your personal invitation \u{1F447}\nhttps:\/\/verified\.prospect-watch\.com\/s\/\S+\n\nStuart Brown\nProspect Watch\nCo-Founder$/u);
  assert.ok(r.chars <= DM_MAX_CHARS);
  assert.doesNotMatch(r.text, /—|72 hours|message coaches|best fits|current NCAA players|Player Impact Rating/i);
});
test('everyone else is unchanged: never "selected"', () => {
  for (const flag of [undefined, false, 'true', 1]) {
    const r = buildClaimDmDetailed({ ...base, selected_applicant: flag });
    assert.doesNotMatch(r.variant, /^SELECTED/);
    assert.doesNotMatch(r.text, /selected/i);
  }
});
test('a contact hold still blocks the SELECTED DM', () => {
  const r = buildClaimDmDetailed({ ...base, selected_applicant: true, contact_hold: true, contact_hold_reasons: ['do_not_contact'] });
  assert.equal(r.text, null);
});
test('class of 2028 leads with the commitments; 2027 and 2031 applicants get no SELECTED DM', () => {
  const r = buildClaimDmDetailed({ ...base, grad_year: 2028, selected_applicant: true });
  assert.equal(r.variant, 'SELECTED_2028_STATE');
  assert.match(r.text, /^Hey Jane! It's Stuart/);
  for (const y of [2026, 2027, 2031]) assert.doesNotMatch(buildClaimDmDetailed({ ...base, grad_year: y, selected_applicant: true }).variant, /^SELECTED/);
});

test('no "just committed" in any selected DM', () => {
  for (const y of [2028, 2029, 2030]) assert.doesNotMatch(buildClaimDmDetailed({ ...base, grad_year: y, selected_applicant: true }).text, /just committed/i);
});

test('selected 2028 applicant link carries the state; others never do', async () => {
  const { inviteLink } = await import('../js/pw-founding-dm.mjs');
  const base = { id: '0f8fad5b-d9cb-469f-a165-70867728950e', name: 'Ava Lopez', sport: 'volleyball', state: 'fl' };
  assert.match(inviteLink({ ...base, grad_year: 2028, selected_applicant: true }), /[?&]st=FL/);
  assert.doesNotMatch(inviteLink({ ...base, grad_year: 2028 }), /st=/);
  assert.match(inviteLink({ ...base, grad_year: 2029, selected_applicant: true }), /[?&]st=FL/);
  assert.doesNotMatch(inviteLink({ ...base, grad_year: 2027, selected_applicant: true }), /st=/);
});

test('every class and state gets the same Selected DM', () => {
  const texts = [[2028, 'TX'], [2028, 'VT'], [2029, null], [2030, 'TX']].map(([g, st]) => buildClaimDmDetailed({ ...base, grad_year: g, state: st, selected_applicant: true }).text);
  for (const t of texts) assert.equal(t, texts[0]);
});

test('Selected DM pastes the short /s/ link (CEO 2026-12-12), never the long invite link', async () => {
  const { buildClaimDmDetailed: b } = await import('../js/pw-founding-dm.mjs');
  const r = b({ id: '33b6113f-cc1a-4d32-b6fd-cf20fc57d3ad', name: 'Zelaya Conley-steger', sport: 'volleyball', grad_year: 2028, state: 'AL', contact_hold: false, selected_applicant: true });
  assert.match(r.text, /\nhttps:\/\/verified\.prospect-watch\.com\/s\/33b6113fcc\n\nStuart Brown/);
  assert.doesNotMatch(r.text, /\/invite\?/);
});

test('the Selected DM fits Instagram for a long first name', () => {
  const r = buildClaimDmDetailed({ ...base, name: 'Maximiliana-Josephine Doe', selected_applicant: true });
  assert.match(r.variant, /^SELECTED/);
  assert.ok(r.chars <= DM_MAX_CHARS);
});

// CEO 2026-12-13 ("Load the new one for them and I'll decide"): an athlete sent an EARLIER Selected DM gets the
// current one loaded; only the current versions count as sent.
test('an earlier Selected DM loads the new one; the current version counts as sent', async () => {
  const { readFileSync } = await import('node:fs');
  const html = readFileSync(new URL('../pw-enrichment.html', import.meta.url), 'utf8');
  const grab = (n) => { const m = new RegExp(`function ${n}\\(a\\)\\{[^\\n]*\\}`).exec(html); assert.ok(m, n); return m[0]; };
  const mode = /function modeOf\(a\)\{[\s\S]*?\n  \}/.exec(html)[0];
  const lib = new Function(`var SELECTED_CLAIM_VERSION='pw-free-profile-claim/2026-12-13.selected-v7',SELECTED_CLAIMED_DM_VERSION='pw-free-profile-claim/2026-12-13.selected-claimed-v7';function seqOf(){return {step:0}}\n${grab('selectedSent')}\n${grab('selectedAny')}\n${grab('selectedOld')}\n${mode}\nreturn {modeOf,selectedOld};`)();
  const at = '2026-12-10T15:00:00Z';
  const old = { selected_applicant: true, claim_dm: { at, version: 'pw-free-profile-claim/2026-12-12.selected-v4' } };
  // Claimed: the new Selected DM loads. Unclaimed (CEO 2026-12-13 "claim DM ... any non claimed athletes"): claim DM 1.
  assert.equal(lib.modeOf({ ...old, claimed: true }), 'selected_claimed'); assert.equal(lib.selectedOld(old), true);
  assert.equal(lib.modeOf(old), 'dm1');
  assert.equal(lib.modeOf({ selected_applicant: true }), 'dm1', 'first contact is always the claim DM');
  const cur = { selected_applicant: true, claimed: true, claim_dm: { at, version: 'pw-free-profile-claim/2026-12-13.selected-v7' } };
  assert.equal(lib.modeOf(cur), 'selected_done');
  assert.equal(lib.modeOf({ claimed: true, selected_applicant: true, claim_dm: { at, version: 'pw-free-profile-claim/2026-12-13.selected-claimed-v7' } }), 'selected_done');
  assert.match(html, /var SELECTED_CLAIM_VERSION='pw-free-profile-claim\/2026-12-13\.selected-v7';/);
  assert.match(html, /New Selected DM ready \(earlier one sent\)/);
});
