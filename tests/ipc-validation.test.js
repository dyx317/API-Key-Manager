const test = require('node:test');
const assert = require('node:assert/strict');

const { validateId, validateSettings } = require('../src/main/ipc');

test('accepts non-empty credential ids', () => {
  assert.equal(validateId(' credential-1 '), 'credential-1');
});

test('rejects malformed credential ids', () => {
  assert.throws(() => validateId({ id: 1 }), /invalid credential id/i);
});

test('normalizes settings into supported bounds', () => {
  assert.deepEqual(validateSettings({ revealTimeoutSeconds: 1, clipboardClearSeconds: 999 }), {
    revealTimeoutSeconds: 5,
    clipboardClearSeconds: 120
  });
});

test('rejects non-object settings', () => {
  assert.throws(() => validateSettings('fast'), /invalid settings/i);
});
