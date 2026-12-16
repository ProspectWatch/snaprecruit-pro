import test from 'node:test';
import assert from 'node:assert/strict';
import { inviteLink, selectedTag, PRIMETIME_2028 } from '../js/pw-founding-dm.mjs';
const base = { id: '33b6113f-cc1a-4d32-b6fd-cf20fc57d3ad', name: 'Zelaya Test', sport: 'volleyball', state: 'FL', selected_applicant: true };
test('class tag: 2029 to 2031 get their class offer', () => {
  for (const g of [2029, 2030, 2031]) assert.equal(new URL(inviteLink({ ...base, grad_year: g })).searchParams.get('k'), `class${g}`);
});
test('class tag: 2028 gets VERIFIED50 now Primetime is on (CEO 2026-12-16), SELECTED50 only if switched off', () => {
  assert.equal(PRIMETIME_2028, true);
  assert.equal(new URL(inviteLink({ ...base, grad_year: 2028 })).searchParams.get('k'), 'verified50');
  assert.equal(selectedTag(2028, { primetime: false }), 'selected50');
  assert.equal(selectedTag(2028, { primetime: true }), 'verified50');
});
test('class tag: non-applicants get no tag', () => {
  assert.equal(new URL(inviteLink({ ...base, grad_year: 2029, selected_applicant: false })).searchParams.get('k'), null);
});
