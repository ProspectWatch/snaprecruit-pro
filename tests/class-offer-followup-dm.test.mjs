// CEO 2026-12-23 (pop-ups "Approve as written" and "Put both in the Office"): after the class offer DM, the sheet shows
// the approved class offer follow-up DM from the site, 3 days later, with its own "sent" record. Never before the
// offer DM, never twice, never while the site holds the athlete.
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
const sel = (on) => `function selectedAny(){return ${on}}function selectedSent(){return ${on}}`;
const build = (selectedDone) => new Function('holdText', 'renderClaimProfile', 'classClaimedDm', `var dmStyle='standard';var dmTone='content';
function classInviteLink(){return ''}function shortDay(iso){return iso?String(iso).slice(5,10):''}
${sel(selectedDone)}function selectedOld(){return false}function oldSelNote(){return ''}
function selectedClaimedDm(a){return 'Selected claimed DM'}
${fn('seqOf')}\n${fn('modeOf')}\n${fn('memberHeld')}\n${fn('memberText')}\n${fn('classFu')}\n${fn('classFuOk')}\n${fn('dmFor')}\nreturn { modeOf, dmFor, classFuOk };`)((r) => 'HOLD ' + (r || []).join(','), render, classClaimedDm);

const FU = 'Hey Sophia! Just following up on your invitation to PW Verified Next.';
const base = { contact_hold: false, offer_refused: false, claim_reply_checked: true, claimed: true, id: '00000000-0000-4000-8000-000000000002',
  sport: 'volleyball', name: 'Sophia Owens', grad_year: 2030, ig_handle: 'sophia', claim_dm: { at: '2026-12-15T12:00:00Z' } };
const sales = (f) => ({ message: 'We have had a chance to review your profile and would like to offer you the opportunity to join PW Verified Next', offerSentAt: '2026-12-15T12:00:00Z',
  followup: { message: FU, sentAt: null, dueAt: '2026-12-18T12:00:00Z', due: true, ...f } });

test('the follow-up DM loads once the claimed class offer DM was sent and the wait is over', () => {
  const t = build(true);
  const a = { ...base, selected_applicant: true, _sales: sales() };
  assert.equal(t.modeOf(a), 'selected_done');
  const dm = t.dmFor(a);
  assert.equal(dm.ok, true);
  assert.equal(dm.text, FU);
  assert.equal(dm.classFollowup, true);
});

test('the follow-up DM after a sales DM from the Office', () => {
  const t = build(false);
  const a = { ...base, selected_applicant: false, sales_dm_at: '2026-12-15T12:00:00Z', _sales: sales() };
  assert.equal(t.modeOf(a), 'sales');
  assert.equal(t.dmFor(a).text, FU);
});

test('not before the wait, never twice, and never while held', () => {
  const t = build(true);
  const early = t.dmFor({ ...base, selected_applicant: true, _sales: sales({ due: false }) });
  assert.equal(early.ok, false);
  assert.match(early.text, /follow-up DM is ready 12-18/);
  const sent = t.dmFor({ ...base, selected_applicant: true, _sales: sales({ sentAt: '2026-12-19T12:00:00Z' }) });
  assert.equal(sent.ok, false);
  assert.match(sent.text, /follow-up DM was sent on 12-19\. No more DMs/);
  const local = { ...base, selected_applicant: true, class_fu_at: '2026-12-23T12:00:00Z', _sales: sales() };
  assert.equal(t.dmFor(local).ok, false);
  const held = t.dmFor({ ...base, selected_applicant: true, _sales: { held: 'Already a member: no sales DM.' } });
  assert.notEqual(held.text, FU);
  assert.equal(held.ok, false);
});

test('a class offer DM not yet sent is untouched (no follow-up in its place)', () => {
  const t = build(false);
  const a = { ...base, selected_applicant: true, claim_dm: null, _sales: { message: 'We have had a chance to review your profile and would like to offer you the opportunity to join PW Verified Next', offerSentAt: null } };
  assert.equal(t.modeOf(a), 'selected_claimed');
  assert.match(t.dmFor(a).text, /would like to offer you/);
});

// CEO 2026-12-23 (pop-up "7 days"): Ready to send lists the follow-up 7 days after the last offer DM with no newer
// DM, no reply, not a member, and the follow-up not sent yet.
const buildReady = (selectedDone) => new Function('holdText', 'renderClaimProfile', 'classClaimedDm', `var dmStyle='standard';var dmTone='content';var CLASS_FU_DAYS=7;
function classInviteLink(){return ''}function shortDay(iso){return iso?String(iso).slice(5,10):''}
${sel(selectedDone)}function selectedOld(){return false}function oldSelNote(){return ''}
function selectedClaimedDm(a){return 'Selected claimed DM'}
${fn('seqOf')}\n${fn('modeOf')}\n${fn('memberHeld')}\n${fn('memberText')}\n${fn('lastContactAt')}\n${fn('listFu')}\n${fn('classFu')}\n${fn('classFuOk')}\n${fn('dmFor')}\n${fn('readyInfo')}\nreturn { readyInfo };`)((r) => 'HOLD ' + (r || []).join(','), render, classClaimedDm);

test('Ready to send: the follow-up 7 days after the offer DM, and only with no newer DM, reply or follow-up', () => {
  const t = buildReady(true);
  const day = (n) => new Date(Date.now() - n * 86400000).toISOString();
  const a = (o) => ({ ...base, selected_applicant: true, claim_dm: { at: day(8), version: 'x.selected-claimed-v7' }, ...o });
  assert.deepEqual(t.readyInfo(a()), { ready: true, next: 'Class offer follow-up DM' });
  const early = t.readyInfo(a({ claim_dm: { at: day(5) } }));
  assert.equal(early.ready, false);
  assert.equal(early.next, 'Class offer follow-up DM');
  assert.ok(early.opensOn);
  assert.equal(t.readyInfo(a({ class_fu_sent_at: day(1) })).next, '');
  assert.notEqual(t.readyInfo(a({ dm_seq: { last: { at: day(2) } } })).next, 'Class offer follow-up DM');
  assert.notEqual(t.readyInfo(a({ dm2: { replied: day(3) } })).next, 'Class offer follow-up DM');
  assert.notEqual(t.readyInfo(a({ offer_refused: true })).ready, true);
  assert.notEqual(t.readyInfo(a({ grad_year: 2026 })).next, 'Class offer follow-up DM');
});
