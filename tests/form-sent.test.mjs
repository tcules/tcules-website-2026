import test from 'node:test';
import assert from 'node:assert/strict';
import { parseSent, sentRecord, sentUntil } from '../src/lib/form-sent.ts';

/* Local-time dates, as the visitor's browser reads them. 27 Nov 2026 is a Friday. */
const at = (y, m, d, h = 10) => new Date(y, m - 1, d, h).getTime();

test('careers runs for 30 days', () => {
  const sent = at(2026, 11, 27);
  assert.equal(sentUntil('careers', sent), sent + 30 * 24 * 60 * 60 * 1000);
});

test('a sales record an older version wrote, name and email included, reads as nothing', () => {
  const now = at(2026, 11, 27);
  const raw = JSON.stringify({
    sales: { sentAt: at(2026, 11, 27, 9), until: now + 86_400_000, contact: { name: 'Maya', email: 'm@n.io' } },
    careers: sentRecord('careers', at(2026, 11, 20)),
  });
  const state = parseSent(raw, now);
  assert.equal('sales' in state, false);
  assert.equal(state.careers?.sentAt, at(2026, 11, 20));
  /* What is written back holds no personal data. */
  assert.equal(JSON.stringify(state).includes('m@n.io'), false);
});

test('a careers record that has run out is dropped', () => {
  const now = at(2026, 12, 30);
  assert.deepEqual(parseSent(JSON.stringify({ careers: sentRecord('careers', at(2026, 11, 20)) }), now), {});
});

test('anything this module did not write reads as nothing sent', () => {
  const now = at(2026, 11, 27);
  for (const raw of [null, '', 'not json', '[]', '7', '{"careers":{"sentAt":"x","until":1}}'])
    assert.deepEqual(parseSent(raw, now), {});
  /* A record from the future (a wrong clock) does not count. */
  const future = JSON.stringify({ careers: { sentAt: now + 60_000, until: now + 120_000 } });
  assert.deepEqual(parseSent(future, now), {});
});
