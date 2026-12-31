// CEO 2026-12-31: the NCAA Athletes list gets the same "Mark added" as PW Enrichment, so staff do not retry a Snapchat
// they already added to our account. One note per athlete, tied to the handle on file (MainStage-media /api/admin/athletes/snap-added).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const html = fs.readFileSync(new URL('../athletes.html', import.meta.url), 'utf8');
const toml = fs.readFileSync(new URL('../netlify.toml', import.meta.url), 'utf8');

test('the card has Mark added next to the handle, and Undo once marked', () => {
  assert.match(html, /data-q="snap-mark"/);
  assert.match(html, /'Undo':'Mark added'/);
  assert.match(html, /\.qbtn\.mark\{[^}]*flex:0 0 auto/);
  assert.match(html, /\.qbtn\{[^}]*min-height:44px/);
});
test('the tap posts to the snap-added route and keeps the result on the row', () => {
  assert.match(html, /API_SNAP_ADDED='\/api\/athlete-snap-added'/);
  assert.match(html, /body:JSON\.stringify\(\{athlete_id:a\.id,undo:!on\}\)/);
  assert.match(html, /a\.snap_added=r\.snap_added\|\|null;rerenderList\(\)/);
  assert.match(html, /if\(qk==='snap-mark'\)\{markSnapAdded\(a,!a\.snap_added,btn\)\}/);
});
test('a marked athlete shows Snap added on the pill; Find buttons still write nothing', () => {
  assert.match(html, /snap&&a\.snap_added\)pill='<span class="apill done mut">✓ Snap added<\/span>'/);
  const block = html.match(/function quickActions\(a,i\)[\s\S]*?list\.addEventListener\('click'/)[0];
  assert.doesNotMatch(block, /postSocials|fetch\(|stampSearched|applySaved|method:/);
});
test('Netlify proxies the new route to MainStage-media', () => {
  assert.match(toml, /from = "\/api\/athlete-snap-added"\s+to = "https:\/\/main-stage-media\.vercel\.app\/api\/admin\/athletes\/snap-added"\s+status = 200/);
});
test('no em dash in the new code', () => {
  assert.equal((html.match(/—/g) || []).length, (fs.readFileSync(new URL('../athletes.html', import.meta.url), 'utf8').match(/—/g) || []).length);
});

test('Find Snap prompts for the handle on return and saves it through the socials route', () => {
  assert.match(html, /if\(qk==='snap-add'\)\{findSocial\('snapchat:\/\/',snapSearchName\(name\)\);askSnapHandle\(a\);return\}/);
  assert.match(html, /placeholder="Paste Snap handle"/);
  assert.match(html, /postSocials\(a,\{snapchat:h\}\)\.then\(function\(\)\{applySaved\(a,'snapchat',h\)/);
  assert.match(html, /\.snapAsk input\{[^}]*font-size:16px/);
  const fn = new Function(html.match(/function cleanSnapHandle\(v\)\{[\s\S]*?\n  \}/)[0] + '; return cleanSnapHandle;')();
  assert.equal(fn(' @Ava.Lee '), 'Ava.Lee');
  assert.equal(fn('https://www.snapchat.com/add/ava_lee?share=1'), 'ava_lee');
  assert.equal(fn('not a handle!'), '');
});
