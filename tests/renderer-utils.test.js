const test = require('node:test');
const assert = require('node:assert/strict');

const { maskSecret, filterCredentials } = require('../src/renderer/utils');

test('masks secrets while preserving recognizable edges', () => {
  assert.equal(maskSecret('sk-1234567890'), 'sk-1••••••7890');
  assert.equal(maskSecret('short'), '••••••••');
});

test('searches credential metadata case-insensitively', () => {
  const credentials = [{
    name: 'Production API', providerName: 'OpenAI', purpose: 'Assistant', notes: 'Primary'
  }];
  assert.equal(filterCredentials(credentials, 'assistant', {}).length, 1);
  assert.equal(filterCredentials(credentials, 'deepseek', {}).length, 0);
});

test('combines status and environment filters', () => {
  const credentials = [
    { name: 'One', status: 'active', environment: 'production' },
    { name: 'Two', status: 'paused', environment: 'production' }
  ];
  assert.deepEqual(filterCredentials(credentials, '', { status: 'paused', environment: 'production' }), [credentials[1]]);
});
