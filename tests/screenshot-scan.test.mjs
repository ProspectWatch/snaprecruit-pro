// Enrichment screenshot scan (CEO 2026-11-29 ET via Revenue & Editorial): every upload goes through the Commitments
// desk scan path in pw-hs-dashboard (/api/hs-screenshot-scan), each scanned field is approved or rejected on its own
// through the review queue's decision, nothing is saved on scan alone, and Snapchat keeps its own Save.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const html = fs.readFileSync(new URL('../pw-enrichment.html', import.meta.url), 'utf8');
const toml = fs.readFileSync(new URL('../netlify.toml', import.meta.url), 'utf8');

test('uploads are scanned through the desk path, by API key, through the same-origin proxy', () => {
  assert.match(html, /API_SCAN='\/api\/hs-screenshot-scan'/);
  assert.match(html, /postJSON\(API_SCAN,\{athlete_id:a\.id,images:\[/);
  assert.doesNotMatch(html.slice(html.indexOf('function scanScreenshotForHandles'), html.indexOf('function decideScan')), /read-profile/, 'the old name-and-handles-only reader is no longer used here');
  assert.match(toml, /from = "\/api\/hs-screenshot-scan"\n  to = "https:\/\/pw-hs-dashboard\.vercel\.app\/api\/hs-screenshot-scan"/);
});

test('each line is decided on its own through approve_fields or reject_fields; a soft warning asks once', () => {
  assert.match(html, /\$\('scApprove'\)\.addEventListener\('click',function\(\)\{decideScan\('approve_fields'\)\}\)/);
  assert.match(html, /\$\('scReject'\)\.addEventListener\('click',function\(\)\{decideScan\('reject_fields'\)\}\)/);
  assert.match(html, /body:JSON\.stringify\(\{action:action,queue_id:p\.queueId,fields:fields/);
  assert.match(html, /Approve again with the check confirmed/);
});

test('Snapchat is shown apart and saved only by its own button, never with the scan', () => {
  const save = html.slice(html.indexOf("$('scSave').addEventListener"), html.indexOf("$('scDismiss').addEventListener"));
  assert.match(save, /var extra=\{id:a\.id,snapchat:snap\};\s*saveSocials\(a,extra\)/);
  assert.doesNotMatch(save, /instagram/, 'Instagram goes through the review, not the Snapchat save');
  assert.match(html, /id="scSnapBox" hidden/);
});

test('no em dashes in the page', () => { assert.doesNotMatch(html, /—/); });

test('only the Screenshot and Commitment slots are scanned; an empty scan never hides lines waiting for a decision (CEO 2027-01-01)', () => {
  assert.match(html, /var SCAN_SLOTS=\{screenshot:true,commitment:true\};/);
  assert.match(html, /if\(SCAN_SLOTS\[slot\]\)scanScreenshotForHandles\(a,dataUrl\);/);
  const show = html.slice(html.indexOf('function showScan'), html.indexOf('function scanScreenshotForHandles'));
  assert.match(show, /if\(!diff\.length&&pendingScan&&pendingScan\.athlete===a&&pendingScan\.diff&&pendingScan\.diff\.length\)return;/);
  assert.ok(show.indexOf('pendingScan.diff.length)return') < show.indexOf("$('scNotes').innerHTML"), 'the guard runs before the notes are replaced');
});
