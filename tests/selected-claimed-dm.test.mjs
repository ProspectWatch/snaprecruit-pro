// CEO 2026-12-13 (approved by pop-up): the Selected DM for athletes who already claimed their profile.
import test from 'node:test';
import assert from 'node:assert/strict';
import { selectedClaimedDm, selectedClaimedEventLine, SELECTED_CLAIMED_DM_VERSION } from '../js/pw-founding-dm.mjs';

const a = { id: '91771904-f4aa-4aaa-8aaa-aaaaaaaaaaaa', name: 'Abigail Zichella', sport: 'volleyball', grad_year: 2029 };

// CEO 2026-12-13 (pop-up "Both"): claimed athletes get the same Selected DM as everyone selected; no event line.
test('claimed athletes get the shared Selected DM, any date', async () => {
  const { selectedDmText } = await import('../js/pw-founding-dm.mjs');
  for (const d of ['2026-12-13T23:00:00Z', '2026-12-21T15:00:00Z']) {
    const t = selectedClaimedDm(a, new Date(d));
    assert.equal(t, selectedDmText('Abigail', 'https://verified.prospect-watch.com/s/91771904f4'));
    assert.doesNotMatch(t, /—|Final Four|regional/);
  }
});

test('the event line helper still follows the calendar (ET)', () => {
  assert.match(selectedClaimedEventLine(new Date('2026-12-14T04:59:00Z')), /regional finals/);
  assert.equal(selectedClaimedEventLine(new Date('2026-12-20T15:00:00Z')), '');
});

test('the version counts as a Selected DM and is a valid claim-DM version', () => {
  assert.match(SELECTED_CLAIMED_DM_VERSION, /selected/);
  assert.match(SELECTED_CLAIMED_DM_VERSION, /^pw-free-profile-claim\/\d{4}-\d{2}-\d{2}\.[a-z0-9.-]{1,40}$/);
});
