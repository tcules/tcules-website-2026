import test from 'node:test';
import assert from 'node:assert/strict';
import { daysSince, intentOf, isIntent, track, withIntent } from '../src/lib/analytics.ts';

/* A form as the events read it: only `elements.namedItem`. */
const formWith = (control) => ({ elements: { namedItem: (name) => (name === 'intent' ? control : null) } });

test('only the four engagements count as an intent', () => {
  for (const value of ['review', 'capacity', 'quote', 'unsure']) assert.ok(isIntent(value));
  for (const value of ['', 'start-pilot', 'Review', undefined, null, 3]) assert.ok(!isIntent(value));
});

test('a form gives its intent from a chip group or a hidden field, and nothing else', () => {
  assert.equal(intentOf(formWith({ value: 'quote' })), 'quote'); // a hidden input
  assert.equal(intentOf(formWith({ value: 'unsure', length: 4 })), 'unsure'); // a RadioNodeList
  assert.equal(intentOf(formWith({ value: '' })), undefined); // no chip checked
  assert.equal(intentOf(formWith({ value: 'start-pilot' })), undefined); // a retired key
  assert.equal(intentOf(formWith(null)), undefined); // a form with no intent
  assert.equal(intentOf(null), undefined);
});

test('an unknown intent leaves the parameter out rather than sending undefined', () => {
  assert.deepEqual(withIntent('review'), { intent: 'review' });
  assert.deepEqual(withIntent(undefined), {});
});

test('days since a send are whole and never negative', () => {
  const day = 86_400_000;
  assert.equal(daysSince(0, 0), 0);
  assert.equal(daysSince(0, day - 1), 0);
  assert.equal(daysSince(0, 3 * day + 5), 3);
  assert.equal(daysSince(10 * day, 0), 0); // a clock moved back
});

test('an event is pushed to the data layer as names and values, and never throws', () => {
  globalThis.window = {};
  track('send_another', { form_type: 'sales', page: '/services', placement: 'sheet', from: 'already_sent' });
  track('sheet_close', { page: '/services', how: 'dismiss', sent: false });
  assert.deepEqual(globalThis.window.dataLayer, [
    { event: 'send_another', form_type: 'sales', page: '/services', placement: 'sheet', from: 'already_sent' },
    { event: 'sheet_close', page: '/services', how: 'dismiss', sent: false },
  ]);
  Object.defineProperty(globalThis.window, 'dataLayer', { value: Object.freeze([]), writable: false });
  assert.doesNotThrow(() => track('sheet_open', { page: '/', cta_id: '/_hero', form: 'standard' }));
  delete globalThis.window;
});
