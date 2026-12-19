// Ready to send now (CEO 2026-12-19: "How can i filer by which of these are eligible to be sent a new DM. They all have
// different contact dates so I need a way to sort so I can send").
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { render } from '../js/pw-claim-profile.mjs';

const html = readFileSync(new URL('../pw-enrichment.html', import.meta.url), 'utf8');
const fn = (name, arg = 'a') => {
  const m = new RegExp(`function ${name}\\(${arg}\\)\\{[\\s\\S]*?\\n  \\}`).exec(html);
  assert.ok(m, name);
  return m[0];
};
const lib = new Function('holdText', 'renderClaimProfile', `var dmStyle='standard';var dmTone='content';
function classInviteLink(){return 'https://verified.prospect-watch.com/s/0000000000'}
function shortDay(iso){var m=/^(\\d{4})-(\\d{2})-(\\d{2})/.exec(String(iso||''));return m?['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][+m[2]-1]+' '+(+m[3]):''}
function esc(x){return String(x)}
function selectedSent(){return false}
function classClaimedDm(a){return 'Thanks for claiming your profile, '+a.name}
function selectedAny(a){return !!(a&&a.claim_dm&&a.claim_dm.at&&/selected/.test(String(a.claim_dm.version||'')))}
${fn('seqOf')}\n${fn('modeOf')}\n${fn('memberHeld')}\n${fn('memberText')}\n${fn('dmFor')}
${fn('lastContactAt')}\n${fn('readyInfo')}\n${fn('readyLine')}\n${fn('readyView', 'rows')}
return { readyInfo, readyLine, readyView, lastContactAt };`)((r) => 'HOLD ' + (r || []).join(','), render);

const base = { contact_hold: false, offer_refused: false, claim_reply_checked: true, profile_unclaimed: true, id: '00000000-0000-4000-8000-000000000001', sport: 'volleyball', name: 'Avery Sample', grad_year: 2029, ig_handle: 'avery' };
const sentOn = (at, due) => ({ ...base, name: 'Sent ' + at, claim_dm: { at }, dm_seq: { last: { step: 1, at }, due, dueOn: due ? null : '2026-12-21T15:00:00Z' } });

test('the follow-up is ready only once its wait is over', () => {
  assert.equal(lib.readyInfo(sentOn('2026-12-18T15:00:00Z', false)).ready, false);
  assert.match(lib.readyLine(sentOn('2026-12-18T15:00:00Z', false)), /Follow-up DM opens Dec 21/);
  const due = lib.readyInfo(sentOn('2026-12-12T15:00:00Z', true));
  assert.equal(due.ready, true);
  assert.equal(due.next, 'Follow-up DM');
  assert.match(lib.readyLine(sentOn('2026-12-12T15:00:00Z', true)), /Ready now: Follow-up DM .* last contact Dec 12/);
});

test('never ready: no Instagram, a contact hold, Can\'t DM, members, sequence complete', () => {
  assert.equal(lib.readyInfo({ ...base, ig_handle: '' }).ready, false);
  assert.equal(lib.readyInfo({ ...base, contact_hold: true }).ready, false);
  assert.equal(lib.readyInfo({ ...base, dm_seq: { blocked: true } }).ready, false);
  assert.equal(lib.readyInfo({ ...base, offer_refused: true, member_tag: 'Member' }).ready, false);
  assert.equal(lib.readyInfo({ ...base, claim_dm: { at: '2026-12-01T00:00:00Z' }, dm_seq: { last: { step: 2, at: '2026-12-05T00:00:00Z' } } }).ready, false);
});

test('a claimed athlete in the class pool is ready for the class offer DM', () => {
  const r = lib.readyInfo({ ...base, claimed: true, selected_applicant: true, profile_unclaimed: false, claim_dm: { at: '2026-12-10T00:00:00Z' } });
  assert.equal(r.ready, true);
  assert.equal(r.next, 'Class offer DM');
});

test('ready list: only due athletes, oldest last contact first, never-contacted last', () => {
  const rows = [sentOn('2026-12-14T00:00:00Z', true), sentOn('2026-12-18T00:00:00Z', false), { ...base, name: 'New' }, sentOn('2026-12-09T00:00:00Z', true)];
  const v = lib.readyView(rows);
  assert.deepEqual(v.map((x) => x.a.name), ['Sent 2026-12-09T00:00:00Z', 'Sent 2026-12-14T00:00:00Z', 'New']);
  assert.deepEqual(v.map((x) => x.i), [3, 0, 2], 'keeps each card tied to its loaded row');
});

test('the page has the button and it works with the other filters', () => {
  assert.match(html, /id="readyBtn"[^>]*>READY TO SEND NOW/);
  assert.match(html, /if\(readyOn\)\{append=false;items=readyView\(lastRows\)\}/);
  assert.doesNotMatch(html.slice(html.indexOf('function readyInfo'), html.indexOf('function readyView')), /\u2014/);
});
