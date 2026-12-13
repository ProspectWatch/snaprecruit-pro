// CEO 2026-12-13 (approved by pop-up): the Selected DM for athletes who already claimed their profile.
import test from 'node:test';
import assert from 'node:assert/strict';
import { selectedClaimedDm, selectedClaimedEventLine, SELECTED_CLAIMED_DM_VERSION } from '../js/pw-founding-dm.mjs';

const a = { id: '91771904-f4aa-4aaa-8aaa-aaaaaaaaaaaa', name: 'Abigail Zichella', sport: 'volleyball', grad_year: 2029 };

test('approved copy, regional finals line at the bottom on Dec 13 ET', () => {
  const t = selectedClaimedDm(a, new Date('2026-12-13T23:00:00Z'));
  assert.ok(t.startsWith("Hey Abigail! Congrats, you've been selected for PW Verified!"));
  assert.ok(t.includes('you get $50 off your first year:\nhttps://verified.prospect-watch.com/s/91771904f4'));
  assert.ok(t.includes('Check out our IG posts at @_prospectwatch to learn more about our Athlete and School Intelligence.'));
  assert.ok(t.endsWith('Are you watching the NCAA regional finals today? Four Final Four spots are on the line!\n\nStephanie, Prospect Watch'));
  assert.ok(!t.includes('—'));
});

test('the event line follows the calendar (ET) and never goes stale', () => {
  assert.match(selectedClaimedEventLine(new Date('2026-12-14T04:59:00Z')), /regional finals/); // 11:59 PM ET Dec 13
  assert.equal(selectedClaimedEventLine(new Date('2026-12-14T05:01:00Z')), 'Are you ready for the NCAA Final Four this week?');
  assert.equal(selectedClaimedEventLine(new Date('2026-12-20T15:00:00Z')), '');
  assert.ok(selectedClaimedDm(a, new Date('2026-12-21T15:00:00Z')).endsWith('Intelligence.\n\nStephanie, Prospect Watch'));
});

test('the version counts as a Selected DM and is a valid claim-DM version', () => {
  assert.match(SELECTED_CLAIMED_DM_VERSION, /selected/);
  assert.match(SELECTED_CLAIMED_DM_VERSION, /^pw-free-profile-claim\/\d{4}-\d{2}-\d{2}\.[a-z0-9.-]{1,40}$/);
});
