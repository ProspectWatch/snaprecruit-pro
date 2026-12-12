import { test } from 'node:test';
import assert from 'node:assert/strict';
import { commitDm, COMMIT_DM_VERSION } from '../js/pw-founding-dm.mjs';

const a = { id: 'fcc158de-bed2-410f-b5f4-58037c885f93', name: 'Addison Garth', sport: 'volleyball', grad_year: 2028, committed: true, commit_school: 'TCU' };
test('commitment DM (CEO 2026-12-12): congratulations, school, one /m/ link, graphic offer, signature', () => {
  const t = commitDm(a);
  assert.match(t, /^Congratulations on your commitment to TCU, Addison!\n\n/);
  assert.match(t, /2 to 3 photos .*commitment graphic, a media day photo, an action shot\) plus your highlight video:/);
  assert.match(t, /\n\nhttps:\/\/verified\.prospect-watch\.com\/m\/fcc158debe\n\n/);
  assert.match(t, /No commitment graphic yet\? We can make one for you\. All we ask is that you help us spread the word about PW Verified\./);
  assert.match(t, /Stephanie, Prospect Watch$/);
  assert.equal((t.match(/https:\/\//g) || []).length, 1);
  assert.doesNotMatch(t, /—/);
});
test('no school: still congratulates; not committed or no id: no DM', () => {
  assert.match(commitDm({ ...a, commit_school: '' }), /^Congratulations on your commitment, Addison!/);
  assert.equal(commitDm({ ...a, committed: false }), null);
  assert.equal(commitDm({ ...a, id: 'x' }), null);
});
test('the version is a claim-DM version the server accepts', () => {
  assert.match(COMMIT_DM_VERSION, /^pw-free-profile-claim\/\d{4}-\d{2}-\d{2}\.[a-z0-9.-]{1,40}$/);
});
test('a claimed athlete is not asked to claim', () => {
  assert.doesNotMatch(commitDm({ ...a, claimed: true }), /claim your free/);
  assert.match(commitDm(a), /You can also claim your free Prospect Watch profile any time\./);
});
