// CEO 2026-11-29: a way to work claimed athletes with no Instagram. Claim status Claimed + Missing Instagram sends
// claimed=yes&missing=ig_handle to /api/hs-athletes (hs-search); Has IG and Missing Instagram never go together.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const html = fs.readFileSync(new URL('../pw-enrichment.html', import.meta.url), 'utf8');

test('the missing-info list offers Missing Instagram as ig_handle', () => {
  assert.match(html, /<option value="ig_handle">Missing Instagram<\/option>/);
  assert.match(html, /\+\(missingInfo\?'&missing='\+encodeURIComponent\(missingInfo\):''\)/);
});

test('Has IG and Missing Instagram clear each other', () => {
  assert.match(html, /if\(hasIgOn&&missingInfoSel\.value==='ig_handle'\)missingInfoSel\.value='';/);
  assert.match(html, /if\(missingInfoSel\.value==='ig_handle'&&hasIgOn\)\{hasIgOn=false;igToggle\.classList\.remove\('on'\)/);
});
