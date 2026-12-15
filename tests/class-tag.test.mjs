import test from 'node:test';
import assert from 'node:assert/strict';
import { inviteLink, selectedTag, PRIMETIME_2028 } from '../js/pw-founding-dm.mjs';
const base = { id: '33b6113f-cc1a-4d32-b6fd-cf20fc57d3ad', name: 'Zelaya Test', sport: 'volleyball', state: 'FL', selected_applicant: true };
test('class tag: 2029 to 2031 get their class offer', () => {
  for (const g of [2029, 2030, 2031]) assert.equal(new URL(inviteLink({ ...base, grad_year: g })).searchParams.get('k'), `class${g}`);
});
test('class tag: 2028 keeps SELECTED50 until Primetime is switched on', () => {
  assert.equal(PRIMETIME_2028, false);
  assert.equal(new URL(inviteLink({ ...base, grad_year: 2028 })).searchParams.get('k'), 'selected50');
  assert.equal(selectedTag(2028, { primetime: true }), 'verified50');
});
test('class tag: non-applicants get no tag', () => {
  assert.equal(new URL(inviteLink({ ...base, grad_year: 2029, selected_applicant: false })).searchParams.get('k'), null);
});
