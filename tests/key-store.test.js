const test = require('node:test');
const assert = require('node:assert/strict');

const { KeyStore } = require('../src/main/key-store');

class MemoryStore {
  constructor(data = {}) { this.data = structuredClone(data); }
  get(key, fallback) { return this.data[key] === undefined ? fallback : structuredClone(this.data[key]); }
  set(key, value) { this.data[key] = structuredClone(value); }
}

const security = {
  encrypt: value => Buffer.from(value).toString('base64'),
  decrypt: value => Buffer.from(value, 'base64').toString('utf8')
};

test('creates encrypted credentials without persisting plaintext', () => {
  const store = new MemoryStore();
  const keyStore = new KeyStore({ store, security, now: () => '2026-07-11T00:00:00.000Z' });
  const created = keyStore.createCredential({
    providerId: 'openai', name: 'Production', secret: 'sk-secret', environment: 'production'
  });

  assert.equal(created.secret, undefined);
  assert.equal(store.data.credentials[0].secret, undefined);
  assert.equal(store.data.credentials[0].encryptedSecret, 'c2stc2VjcmV0');
  assert.equal(keyStore.revealCredential(created.id), 'sk-secret');
});

test('migrates legacy apiKey values to encrypted records', () => {
  const store = new MemoryStore({
    apiKeys: [{ id: 7, platform: 'OpenAI', serviceName: 'Legacy', apiKey: 'sk-old', isActive: true }]
  });
  new KeyStore({ store, security, now: () => '2026-07-11T00:00:00.000Z' });

  assert.equal(store.data.credentials[0].encryptedSecret, 'c2stb2xk');
  assert.equal(store.data.credentials[0].apiKey, undefined);
  assert.equal(store.data.schemaVersion, 2);
});

test('exports encrypted credentials and rejects destructive invalid imports', () => {
  const store = new MemoryStore();
  const keyStore = new KeyStore({ store, security });
  keyStore.createCredential({ providerId: 'openai', name: 'One', secret: 'sk-one' });
  const backup = keyStore.exportBackup();

  assert.equal(JSON.stringify(backup).includes('sk-one'), false);
  assert.throws(() => keyStore.importBackup({ schemaVersion: 99 }), /unsupported/i);
  assert.equal(keyStore.listCredentials().length, 1);
});

test('rejects malformed encrypted records without mutating local data', () => {
  const keyStore = new KeyStore({ store: new MemoryStore(), security });
  keyStore.createCredential({ providerId: 'openai', name: 'Safe', secret: 'sk-safe' });

  assert.throws(() => keyStore.importBackup({
    schemaVersion: 2,
    providers: [],
    credentials: [{ id: 'broken', name: 'Broken' }]
  }), /encrypted credential/i);
  assert.equal(keyStore.listCredentials().length, 1);
});

test('updates and deletes a credential', () => {
  const keyStore = new KeyStore({ store: new MemoryStore(), security });
  const created = keyStore.createCredential({ providerId: 'openai', name: 'One', secret: 'sk-one' });
  const updated = keyStore.updateCredential(created.id, {
    providerId: 'anthropic', name: 'Two', secret: 'sk-two', status: 'paused'
  });

  assert.equal(updated.name, 'Two');
  assert.equal(updated.status, 'paused');
  assert.equal(keyStore.deleteCredential(created.id), true);
  assert.throws(() => keyStore.deleteCredential(created.id), /not found/i);
});

test('deduplicates providers and reassigns their credentials', () => {
  const store = new MemoryStore({
    schemaVersion: 2,
    providers: [
      { id: 'zhipu', name: '智谱 AI', icon: 'Z', accentColor: '#111111' },
      { id: 'zhipu-copy', name: '智谱AI', icon: 'Z', accentColor: '#222222' }
    ],
    credentials: [
      { id: 'one', providerId: 'zhipu', name: 'One', encryptedSecret: 'b25l' },
      { id: 'two', providerId: 'zhipu-copy', name: 'Two', encryptedSecret: 'dHdv' }
    ],
    activity: [],
    settings: { revealTimeoutSeconds: 10, clipboardClearSeconds: 30 }
  });

  const keyStore = new KeyStore({ store, security });

  assert.equal(keyStore.listProviders().length, 1);
  assert.deepEqual(keyStore.listCredentials().map(item => item.providerId), ['zhipu', 'zhipu']);
  assert.equal(keyStore.listProviders()[0].website, 'https://open.bigmodel.cn/');
});

test('creates and deletes an empty custom provider', () => {
  const keyStore = new KeyStore({ store: new MemoryStore(), security });
  const provider = keyStore.createProvider({
    name: 'My Gateway', website: 'https://gateway.example.com', accentColor: '#123456'
  });

  assert.equal(provider.name, 'My Gateway');
  assert.equal(provider.website, 'https://gateway.example.com/');
  assert.equal(keyStore.deleteProvider(provider.id), true);
});
