// "Committed to" picker (CEO 2026-11-29 ET): the Office Commitments desk picker in the enrichment tool. Search our
// school list, pick (logo, division, conference), or keep a typed name marked "Not in our school list".
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const html = fs.readFileSync(new URL('../pw-enrichment.html', import.meta.url), 'utf8');
const toml = fs.readFileSync(new URL('../netlify.toml', import.meta.url), 'utf8');

test('searches our school list through pw-hs-dashboard, same-origin, with logos', () => {
  assert.match(html, /API_COMMIT_SCHOOLS='\/api\/hs-commit-schools'/);
  assert.match(toml, /from = "\/api\/hs-commit-schools"\n  to = "https:\/\/pw-hs-dashboard\.vercel\.app\/api\/hs-commit-schools"/);
  assert.match(toml, /from = "\/api\/school-logo\/\*"\n  to = "https:\/\/pw-hs-dashboard\.vercel\.app\/api\/school-logo\/:splat"/);
  assert.doesNotMatch(html, /COMMIT_SCHOOLS=\[|commitSchoolList/, 'the old static suggest list is gone');
});

test('the desk states: matches our school list, or not in our school list (saved as typed); never a silent guess', () => {
  assert.match(html, /'Matches our school list'/);
  assert.match(html, /'Not in our school list\. It will be saved as typed\.'/);
  assert.match(html, /'Use "'\+q\.slice\(0,40\)\+'" \(not in list\)'/);
  assert.match(html, /hit\.length===1/, 'a saved college shows as matched only on an exact single match');
  assert.match(html, /commit_school:\$\('eCommitSchool'\)\.value\.trim\(\)/, 'Save sends the chosen name as before');
  assert.doesNotMatch(html, /—/);
});
