import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanHeardAbout, HEARD_ABOUT } from '../src/lib/heard-about.ts';

test('keeps known answers once each, in the order given', () => {
  assert.deepEqual(cleanHeardAbout(['linkedin', 'search', 'linkedin']), ['linkedin', 'search']);
});

test('drops anything that is not one of the six answers', () => {
  assert.deepEqual(cleanHeardAbout(['LinkedIn', 'tiktok', 7, null, 'other']), ['other']);
});

test('an empty list stays empty, so a reader can unpick everything', () => {
  assert.deepEqual(cleanHeardAbout([]), []);
});

test('the six keys match the CMS list', () => {
  assert.deepEqual(
    HEARD_ABOUT.map((option) => option.value),
    ['search', 'ai_assistant', 'linkedin', 'clutch', 'colleague', 'other'],
  );
});
