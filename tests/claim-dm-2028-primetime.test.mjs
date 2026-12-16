import test from 'node:test';
import assert from 'node:assert/strict';
import { render } from '../js/pw-claim-profile.mjs';

const ctx = (gradYear) => ({ athleteFirst: 'Emily', gradYear, sport: 'volleyball', gender: 'F', athleteId: '94a41b97-9fb4-49d3-8170-22d85da1d0a9', eligibilityChecked: true, suppressionChecked: true, profileUnclaimed: true });

test('DM 1: Class of 2028 names Primetime Recruiting; other classes keep Founding Athlete', () => {
  for (const tone of ['content', 'basic']) {
    const d28 = render(ctx(2028), { channel: 'dm', audience: 'athlete', variant: 'general', tone });
    assert.equal(d28.ok, true);
    assert.match(d28.body, /our Primetime Recruiting offer\./);
    assert.doesNotMatch(d28.body, /Founding Athlete/);
    const d29 = render(ctx(2029), { channel: 'dm', audience: 'athlete', variant: 'general', tone });
    assert.match(d29.body, /our Founding Athlete offer\./);
  }
});
