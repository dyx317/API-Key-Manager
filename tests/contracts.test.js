const test = require('node:test');
const assert = require('node:assert/strict');

const {
  normalizeCredentialInput,
  normalizeProviderInput,
  suggestProvider,
  validateImportPayload
} = require('../src/main/contracts');

test('normalizes a valid credential input', () => {
  assert.deepEqual(normalizeCredentialInput({
    providerId: 'openai',
    name: ' Production ',
    secret: ' sk-live ',
    environment: 'production'
  }), {
    providerId: 'openai',
    name: 'Production',
    secret: 'sk-live',
    environment: 'production',
    purpose: '',
    status: 'active',
    notes: ''
  });
});

test('rejects credentials with missing required values', () => {
  assert.throws(() => normalizeCredentialInput({ name: 'Test' }), /provider/i);
});

test('rejects imports without a supported schema version', () => {
  assert.throws(() => validateImportPayload({ schemaVersion: 99 }), /unsupported/i);
});

test('accepts an encrypted versioned backup', () => {
  const payload = {
    schemaVersion: 2,
    exportedAt: '2026-07-11T00:00:00.000Z',
    providers: [],
    credentials: []
  };

  assert.equal(validateImportPayload(payload), payload);
});

test('normalizes a custom provider with an HTTPS website', () => {
  assert.deepEqual(normalizeProviderInput({
    name: ' My Gateway ', website: 'https://gateway.example.com', accentColor: '#123456'
  }), {
    name: 'My Gateway', website: 'https://gateway.example.com/', accentColor: '#123456'
  });
});

test('rejects unsafe provider website protocols', () => {
  assert.throws(() => normalizeProviderInput({ name: 'Unsafe', website: 'javascript:alert(1)' }), /website/i);
});

test('suggests known provider branding from its name', () => {
  assert.deepEqual(suggestProvider('Open AI'), {
    website: 'https://developers.openai.com/',
    accentColor: '#111111',
    logo: '../../assets/providers/openai.svg'
  });
});
