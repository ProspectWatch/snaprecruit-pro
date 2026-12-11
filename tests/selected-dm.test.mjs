import test from 'node:test';
import assert from 'node:assert/strict';
import { buildClaimDmDetailed, DM_MAX_CHARS } from '../js/pw-founding-dm.mjs';
const base = { id: '0a1b2c3d-1111-2222-3333-444455556666', name: 'Jane Doe', sport: 'volleyball', grad_year: 2029, state: 'TX', contact_hold: false };
test('applicant gets the SELECTED DM, under the cap, link kept, no em dash or price', () => {
  const r = buildClaimDmDetailed({ ...base, selected_applicant: true });
  assert.equal(r.variant, 'SELECTED');
  assert.match(r.text, /You've been selected for PW Verified/);
  const linkLen = r.text.match(/https:\/\/\S+/)[0].length;
  assert.ok(r.chars - linkLen < 450, 'short: the landing page carries the detail');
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
test('class of 2028 leads with the commitments; 2027 and 2031 applicants get no SELECTED DM', () => {
  const r = buildClaimDmDetailed({ ...base, grad_year: 2028, selected_applicant: true });
  assert.equal(r.variant, 'SELECTED_2028');
  assert.match(r.text, /311 ranked Class of 2028 Prospect Watch athletes have committed/);
  for (const y of [2026, 2027, 2031]) assert.notEqual(buildClaimDmDetailed({ ...base, grad_year: y, selected_applicant: true }).variant, 'SELECTED');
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
