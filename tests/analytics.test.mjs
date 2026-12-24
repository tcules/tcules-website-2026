import test from 'node:test';
import assert from 'node:assert/strict';
import { conversionFor, intentOf, isIntent, track, withIntent } from '../src/lib/analytics.ts';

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

test('a sales send is the lead, an application its own event, a privacy request none', () => {
  assert.equal(conversionFor('sales'), 'enquiry_accepted');
  assert.equal(conversionFor('careers'), 'application_submitted');
  assert.equal(conversionFor('privacy'), null);
});

test('an event is pushed to the data layer as names and values, and never throws', () => {
  globalThis.window = {};
  track('enquiry_accepted', { origin_route: '/services', placement: 'close', cta_id: '/services_hero', intent: 'quote' });
  track('form_validation_error', { form_type: 'sales', field_names: 'email,name' });
  /* Without the cleared parameters, which the next test covers. */
  assert.deepEqual(JSON.parse(JSON.stringify(globalThis.window.dataLayer)), [
    { event: 'enquiry_accepted', origin_route: '/services', placement: 'close', cta_id: '/services_hero', intent: 'quote' },
    { event: 'form_validation_error', form_type: 'sales', field_names: 'email,name' },
  ]);
  Object.defineProperty(globalThis.window, 'dataLayer', { value: Object.freeze([]), writable: false });
  assert.doesNotThrow(() => track('form_send_error', { form_type: 'sales', reason: 'network' }));
  delete globalThis.window;
});

test('an event clears the values an earlier one left in Tag Manager', () => {
  globalThis.window = {};
  /* Tag Manager's memory: each push is written over the last, an explicit undefined included. */
  const remembered = () => Object.assign({}, ...globalThis.window.dataLayer);

  track('cta_click', { cta_id: '/services_hero', placement: 'hero', destination: 'popup', intent: 'quote' });
  assert.equal(remembered().cta_id, '/services_hero');

  track('enquiry_accepted', { origin_route: '/about', placement: 'enquiry', surface: 'inline', entry: 'inline_discovery' });
  assert.equal(remembered().cta_id, undefined);
  assert.equal(remembered().intent, undefined);
  assert.equal(remembered().destination, undefined);
  assert.equal(remembered().entry, 'inline_discovery');
  assert.equal(remembered().placement, 'enquiry');

  track('newsletter_signup', {});
  assert.deepEqual(JSON.parse(JSON.stringify(remembered())), { event: 'newsletter_signup' });
  delete globalThis.window;
});
