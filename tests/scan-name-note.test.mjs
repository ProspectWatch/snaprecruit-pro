// CEO directive 2026-11-29: a different name never blocks the enrichment scan. The tool shows the server's one neutral
// line ("Name on screenshot: May Durrill (record: Dorothy Durrill)") above the facts, escaped, with no extra confirm.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const html = fs.readFileSync(new URL('../pw-enrichment.html', import.meta.url), 'utf8');

test('the scan box shows name_note first, escaped', () => {
  assert.match(html, /var notes=\(body&&body\.name_note\?'<p class="scNote" data-name-note>'\+esc\(body\.name_note\)\+'<\/p>':''\)\+/);
});

test('approving the scan has no name confirm step; the only prompt is the review gate (duplicates, class, position)', () => {
  const decide = html.slice(html.indexOf('function decideScan'), html.indexOf("$('scApprove')"));
  assert.ok(decide.length > 0);
  assert.doesNotMatch(decide, /nmConfirm|name_mismatch/);
  assert.equal((decide.match(/confirm\(/g) || []).length, 1);
  assert.match(decide, /o\.res\.status===409&&!ack&&\/Approve again with the check confirmed\//);
});
