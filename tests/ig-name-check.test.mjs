// Instagram name check in the enrichment tool (CEO 2026-11-29 ET: "Save failed"). /api/hs-athlete-socials refuses a
// handle that does not show the athlete's name (422 handle_name_mismatch) until a person confirms it. The page shows
// the handle, lets staff open it, and resends with name_mismatch_ok only on "Yes, it's her"; every other failure shows
// the server's reason.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const html = fs.readFileSync(new URL('../pw-enrichment.html', import.meta.url), 'utf8');

test('postJSON keeps the server code and reason', () => {
  assert.match(html, /e\.code=b\.code\|\|null;e\.status=res\.status;throw e/);
});

test('a name mismatch asks once; name_mismatch_ok is sent only from the Yes button', () => {
  assert.match(html, /e\.code==='handle_name_mismatch'&&extra\.instagram&&extra\.name_mismatch_ok!==true/);
  const sends = html.match(/name_mismatch_ok:true/g) || [];
  assert.equal(sends.length, 1, 'one place sets the flag');
  assert.match(html, /\$\('nmYes'\)\.onclick=function\(\)\{[\s\S]{0,120}name_mismatch_ok:true/);
  assert.match(html, /id="nmOpen" href="#" target="_blank" rel="noopener">OPEN IG/);
  assert.match(html, /CLIPS_RE=\/\(clips\|highlights\?/);
});

test('both Instagram save paths go through the check; no bare SAVE FAILED. TRY AGAIN', () => {
  assert.equal((html.match(/saveSocials\(a,extra\)\.then/g) || []).length, 2, 'both save buttons call it');
  assert.doesNotMatch(html, /SAVE FAILED\. TRY AGAIN/);
  assert.match(html, /\$\('saveErr'\)\.textContent=saveErrText\(e\)/);
});

test('a failed scan save keeps the detected handle so SAVE can be tried again', () => {
  const save = html.slice(html.indexOf("$('scSave').addEventListener"), html.indexOf("$('scDismiss').addEventListener"));
  assert.doesNotMatch(save, /pendingScan=null/, 'a failed save never drops the detected handle');
  assert.doesNotMatch(html, /—/);
});
