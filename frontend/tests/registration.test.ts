import assert from 'node:assert/strict';
import test from 'node:test';
import {
  cleanPlayerName,
  DUPLICATE_REGISTRATION_MESSAGE,
  isDuplicateRegistrationError,
} from '../src/utils/registration.ts';

test('cleans phone input whitespace without losing names or accents', () => {
  assert.equal(cleanPlayerName('  Siddhesh   Dhole  '), 'Siddhesh Dhole');
  assert.equal(cleanPlayerName('\tJosé\n Kumar\t'), 'José Kumar');
  assert.equal(cleanPlayerName("Anne-Marie O'Neil"), "Anne-Marie O'Neil");
});

test('identifies database uniqueness failures without misclassifying network or permissions errors', () => {
  assert.equal(isDuplicateRegistrationError({ code: '23505' }), true);
  assert.equal(isDuplicateRegistrationError({ code: '42501' }), false);
  assert.equal(isDuplicateRegistrationError({ code: 'PGRST202' }), false);
  assert.equal(isDuplicateRegistrationError({}), false);
  assert.match(DUPLICATE_REGISTRATION_MESSAGE, /already registered/);
});
