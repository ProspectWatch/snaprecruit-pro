// Personal review flow (CEO 2026-12-23; the site's PW_PERSONAL_REVIEW switch, pw-hs-dashboard lib/personalReviewDm.js):
// when the site answers flow 'personal-review', the sheet loads the no-pitch welcome first and records it as its own
// send, then the personal review once the site says it is due (24 hours after the welcome), recorded as the follow-up.
// Without the flow (switch off) the sheet is unchanged, and once the flow is on the local class offer pitch is never
// used as a fallback.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { render } from '../js/pw-claim-profile.mjs';
import { classClaimedDm } from '../js/pw-founding-dm.mjs';

const html = readFileSync(new URL('../pw-enrichment.html', import.meta.url), 'utf8');
const fn = (name) => {
  const m = new RegExp(`function ${name}\\([a-z,]*\\)\\{[\\s\\S]*?\\n  \\}`).exec(html) || new RegExp(`function ${name}\\([a-z,]*\\)\\{[^\\n]*\\}`).exec(html);
  assert.ok(m, name);
  return m[0];
};
const build = ({ selectedDone = false, seen = false } = {}) => new Function('holdText', 'renderClaimProfile', 'classClaimedDm', `var dmStyle='standard';var dmTone='content';var REVIEW_WAIT_MS=24*3600*1000;
function classInviteLink(){return ''}function shortDay(iso){return iso?String(iso).slice(5,10):''}
function selectedAny(){return ${selectedDone}}function selectedSent(){return ${selectedDone}}function selectedOld(){return false}function oldSelNote(){return ''}
function selectedClaimedDm(a){return 'Selected claimed DM'}function personalFlowSeen(){return ${seen}}
${fn('seqOf')}\n${fn('modeOf')}\n${fn('memberHeld')}\n${fn('memberText')}\n${fn('dmParts')}\n${fn('bothCopied')}\n${fn('personalFlow')}\n${fn('personalOk')}\n${fn('listReview')}\n${fn('classFu')}\n${fn('classFuOk')}\n${fn('dmFor')}\nreturn { modeOf, dmFor, personalFlow, personalOk, listReview };`)((r) => 'HOLD ' + (r || []).join(','), render, classClaimedDm);

const WELCOME = 'Hey Nola, welcome to Prospect Watch! Your profile is claimed and ready for you.';
const REVIEW = 'Nola, your profile looks great! You more than doubled your kills this season (165, up from 77).';
const base = { contact_hold: false, offer_refused: false, claim_reply_checked: true, claimed: true, selected_applicant: true, id: '00000000-0000-4000-8000-000000000002',
  sport: 'volleyball', name: 'Nola Hondorf', grad_year: 2029, ig_handle: 'nola' };

test('stage welcome: the welcome DM loads and is ready; nothing from the old pitch', () => {
  const t = build();
  const a = { ...base, _sales: { ok: true, flow: 'personal-review', stage: 'welcome', message: WELCOME, welcome: { sentAt: null } } };
  assert.equal(t.modeOf(a), 'selected_claimed');
  const dm = t.dmFor(a);
  assert.equal(dm.ok, true);
  assert.equal(dm.text, WELCOME);
  assert.equal(dm.personal, 'welcome');
  assert.equal(t.personalOk(a, 'welcome'), true);
});

test('after the welcome is marked here, the review waits; the site says due, the review loads; then done', () => {
  const t = build();
  const sent = { ...base, welcome_dm_at: '2026-12-22T15:00:00Z', _sales: { ok: true, flow: 'personal-review', stage: 'welcome', message: WELCOME, welcome: { sentAt: null } } };
  let dm = t.dmFor(sent);
  assert.equal(dm.ok, false);
  assert.match(dm.text, /personal review DM is ready 12-23/);
  const due = { ...base, _sales: { ok: true, flow: 'personal-review', stage: 'review', message: REVIEW, review: { sentAt: null, dueAt: '2026-12-23T15:00:00Z', due: true } } };
  dm = t.dmFor(due);
  assert.equal(dm.ok, true);
  assert.equal(dm.text, REVIEW);
  assert.equal(dm.personal, 'review');
  const done = { ...due, class_fu_at: '2026-12-24T12:00:00Z' };
  dm = t.dmFor(done);
  assert.equal(dm.ok, false);
  assert.match(dm.text, /personal review DM was sent on 12-24\. No more DMs/);
});

test('an athlete already offered (selected done) gets the review as the follow-up; members are held', () => {
  const t = build({ selectedDone: true });
  const a = { ...base, claim_dm: { at: '2026-12-10T12:00:00Z', version: 'x-selected' }, _sales: { ok: true, flow: 'personal-review', stage: 'review', message: REVIEW, offerSentAt: '2026-12-10T12:00:00Z',
    review: { sentAt: null, due: true }, followup: { message: REVIEW, sentAt: null, due: true } } };
  assert.equal(t.modeOf(a), 'selected_done');
  assert.equal(t.dmFor(a).text, REVIEW);
  const m = t.dmFor({ ...a, offer_refused: true });
  assert.equal(m.ok, false);
  assert.notEqual(m.text, REVIEW);
});

test('switch off on the site: no flow, the sheet is unchanged (the class offer DM)', () => {
  const t = build();
  const a = { ...base, _sales: { ok: true, message: 'We have had a chance to review your profile and would like to offer you the opportunity to join PW Verified Rising' } };
  assert.equal(t.personalFlow(a), null);
  const dm = t.dmFor(a);
  assert.equal(dm.classOffer, true);
});

test('once the flow is on, no local pitch while loading or held', () => {
  const t = build({ seen: true });
  const loading = t.dmFor({ ...base });
  assert.equal(loading.ok, false);
  assert.match(loading.text, /Loading/);
  const held = t.dmFor({ ...base, _sales: { held: 'No membership is on sale right now, so there is no sales DM.' } });
  assert.equal(held.ok, false);
  assert.doesNotMatch(held.text, /would like to offer/);
});

test('Ready to send: the review 24 hours after the welcome on record, never twice', () => {
  const t = build();
  const now = Date.now();
  const r = t.listReview({ ...base, welcome_dm_at: new Date(now - 25 * 3600000).toISOString() });
  assert.equal(r.due, true);
  assert.equal(t.listReview({ ...base, welcome_dm_at: new Date(now - 2 * 3600000).toISOString() }).due, false);
  assert.equal(t.listReview({ ...base, welcome_dm_at: new Date(now - 25 * 3600000).toISOString(), class_fu_sent_at: new Date().toISOString() }), null);
  assert.equal(t.listReview({ ...base }), null);
  assert.match(html, /kind==='welcome'\?\{id:a\.id,kind:'sales_dm',sent:true,welcome:true,via:'enrichment'\}/);
  assert.match(html, /I SENT IT \\u00b7 WELCOME DM/);
});

test('two parts (CEO 2026-12-24): the welcome and the review carry both parts; one I sent it, after both are copied', () => {
  const t = build();
  const P = ['Part one text.', 'Part two text with the link.'];
  const w = t.dmFor({ ...base, _sales: { ok: true, flow: 'personal-review', stage: 'welcome', message: P.join('\n\n'), parts: P, welcome: { sentAt: null } } });
  assert.deepEqual(w.parts, P);
  assert.equal(w.text, P.join('\n\n'));
  const r = t.dmFor({ ...base, _sales: { ok: true, flow: 'personal-review', stage: 'review', message: P.join('\n\n'), parts: P, review: { sentAt: null, due: true } } });
  assert.deepEqual(r.parts, P);
  // A bad parts value from the site falls back to the single message.
  const bad = t.dmFor({ ...base, _sales: { ok: true, flow: 'personal-review', stage: 'review', message: 'One.', parts: ['only one'], review: { due: true } } });
  assert.equal(bad.parts, null);
  assert.match(html, /<p class="dmHint dmPartLabel" id="dmPart1Label" hidden>Part 1<\/p>/);
  assert.match(html, /<p class="dmHint dmPartLabel" id="dmPart2Label">Part 2<\/p>/);
  assert.match(html, /id="dmCopy2" type="button" disabled>COPY PART 2</);
  assert.match(html, /COPY PART 1 \+ OPEN DM/);
  assert.match(html, /function dmCopyText\(a\)\{var d=dmFor\(a\);return d\.parts&&d\.ok\?d\.parts\[0\]:d\.text\}/);
  assert.match(html, /return \{held:false,text:dmCopyText\(a\)\};/);
  assert.match(html, /dmBusy\|\|\(dmFor\(a\)\.parts&&!bothCopied\(a\)\)\?' disabled'/);
});
