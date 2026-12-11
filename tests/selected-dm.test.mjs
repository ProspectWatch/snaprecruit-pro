import test from 'node:test';
import assert from 'node:assert/strict';
import { buildClaimDmDetailed, DM_MAX_CHARS } from '../js/pw-founding-dm.mjs';
const base = { id: '0a1b2c3d-1111-2222-3333-444455556666', name: 'Jane Doe', sport: 'volleyball', grad_year: 2029, state: 'TX', contact_hold: false };
test('applicant gets the SELECTED DM, under the cap, link kept, no em dash or price', () => {
  const r = buildClaimDmDetailed({ ...base, selected_applicant: true });
  assert.equal(r.variant, 'SELECTED');
  assert.match(r.text, /You've been selected for PW Verified/);
  assert.match(r.text, /https:\/\/\S+/);
  assert.ok(r.chars <= DM_MAX_CHARS);
  assert.doesNotMatch(r.text, /—|\$\d/);
});
test('everyone else is unchanged: never "selected"', () => {
  for (const flag of [undefined, false, 'true', 1]) {
    const r = buildClaimDmDetailed({ ...base, selected_applicant: flag });
    assert.notEqual(r.variant, 'SELECTED');
    assert.doesNotMatch(r.text, /selected/i);
  }
});
test('a contact hold still blocks the SELECTED DM', () => {
  const r = buildClaimDmDetailed({ ...base, selected_applicant: true, contact_hold: true, contact_hold_reasons: ['do_not_contact'] });
  assert.equal(r.text, null);
});
