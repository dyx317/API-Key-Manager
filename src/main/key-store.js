const crypto = require('crypto');
const {
  SCHEMA_VERSION,
  DEFAULT_PROVIDERS,
  normalizeCredentialInput,
  normalizeProviderInput,
  normalizeProviderName,
  websiteForProvider,
  suggestProvider,
  validateImportPayload
} = require('./contracts');

class KeyStore {
  constructor({ store, security, now = () => new Date().toISOString() }) {
    this.store = store;
    this.security = security;
    this.now = now;
    this.initialize();
  }

  initialize() {
    if (this.store.get('schemaVersion') !== SCHEMA_VERSION) {
      const legacy = this.store.get('apiKeys', []);
      if (legacy.length) this.migrateLegacy(legacy);
    }
    if (!this.store.get('providers')) this.store.set('providers', DEFAULT_PROVIDERS);
    if (!this.store.get('credentials')) this.store.set('credentials', []);
    if (!this.store.get('activity')) this.store.set('activity', []);
    if (!this.store.get('settings')) {
      this.store.set('settings', { revealTimeoutSeconds: 10, clipboardClearSeconds: 30 });
    }
    this.deduplicateProviders();
    this.store.set('schemaVersion', SCHEMA_VERSION);
  }

  deduplicateProviders() {
    const providers = this.store.get('providers', []);
    const unique = [];
    const canonicalByName = new Map();
    const replacements = new Map();

    for (const provider of providers) {
      const normalizedName = normalizeProviderName(provider.name);
      if (!normalizedName || !provider.id) continue;
      const canonical = canonicalByName.get(normalizedName);
      if (canonical) {
        replacements.set(provider.id, canonical.id);
      } else {
        const suggestion = suggestProvider(provider.name);
        const normalizedProvider = {
          ...provider,
          name: String(provider.name).trim(),
          icon: provider.icon || String(provider.name).trim().slice(0, 1).toUpperCase(),
          website: provider.website || suggestion.website,
          accentColor: provider.accentColor || suggestion.accentColor,
          logo: provider.logo || suggestion.logo
        };
        canonicalByName.set(normalizedName, normalizedProvider);
        unique.push(normalizedProvider);
      }
    }

    const credentials = this.store.get('credentials', []).map(credential => ({
      ...credential,
      providerId: replacements.get(credential.providerId) || credential.providerId
    }));
    this.store.set('providers', unique);
    this.store.set('credentials', credentials);
  }

  migrateLegacy(records) {
    const providers = [...DEFAULT_PROVIDERS];
    const byName = new Map(providers.map(provider => [provider.name.toLowerCase(), provider]));
    const credentials = records.map(record => {
      const providerName = String(record.platform || '自定义').trim();
      let provider = byName.get(providerName.toLowerCase());
      if (!provider) {
        provider = {
          id: `custom-${crypto.randomUUID()}`,
          name: providerName,
          icon: providerName.slice(0, 1).toUpperCase(),
          accentColor: '#7b8498'
        };
        providers.push(provider);
        byName.set(providerName.toLowerCase(), provider);
      }
      const timestamp = record.createdAt || this.now();
      return {
        id: String(record.id || crypto.randomUUID()),
        providerId: provider.id,
        name: String(record.serviceName || record.name || '未命名密钥'),
        encryptedSecret: this.security.encrypt(String(record.apiKey || record.secret || '')),
        environment: 'development',
        purpose: '',
        status: record.isActive === false ? 'paused' : 'active',
        notes: String(record.description || ''),
        createdAt: timestamp,
        updatedAt: timestamp,
        lastUsedAt: null
      };
    });
    this.store.set('providers', providers);
    this.store.set('credentials', credentials);
    this.store.set('apiKeys', []);
  }

  listProviders() {
    return this.store.get('providers', DEFAULT_PROVIDERS);
  }

  createProvider(input) {
    const normalized = normalizeProviderInput(input);
    const suggestion = suggestProvider(normalized.name);
    const providers = this.listProviders();
    if (providers.some(provider => normalizeProviderName(provider.name) === normalizeProviderName(normalized.name))) {
      throw new Error('Provider already exists');
    }
    const provider = {
      id: `custom-${crypto.randomUUID()}`,
      name: normalized.name,
      icon: normalized.name.slice(0, 1).toUpperCase(),
      accentColor: input.accentColor ? normalized.accentColor : suggestion.accentColor,
      website: normalized.website || suggestion.website,
      logo: suggestion.logo,
      custom: true,
      createdAt: this.now()
    };
    this.store.set('providers', [...providers, provider]);
    return provider;
  }

  deleteProvider(id) {
    const providerId = String(id);
    if (this.store.get('credentials', []).some(credential => credential.providerId === providerId)) {
      throw new Error('Provider still has credentials');
    }
    const providers = this.listProviders();
    const next = providers.filter(provider => provider.id !== providerId);
    if (next.length === providers.length) throw new Error('Provider not found');
    this.store.set('providers', next);
    return true;
  }

  listCredentials(filters = {}) {
    let credentials = this.store.get('credentials', []);
    if (filters.providerId) credentials = credentials.filter(item => item.providerId === filters.providerId);
    if (filters.status) credentials = credentials.filter(item => item.status === filters.status);
    if (filters.environment) credentials = credentials.filter(item => item.environment === filters.environment);
    return credentials.map(item => this.toPublic(item));
  }

  getDashboard() {
    const providers = this.listProviders();
    const credentials = this.listCredentials();
    const recent = [...credentials]
      .filter(item => item.lastUsedAt)
      .sort((left, right) => right.lastUsedAt.localeCompare(left.lastUsedAt))
      .slice(0, 4);
    return { providers, credentials, recent, activity: this.getActivity().slice(0, 8) };
  }

  createCredential(input) {
    const normalized = normalizeCredentialInput(input);
    const timestamp = this.now();
    const record = {
      id: crypto.randomUUID(),
      providerId: normalized.providerId,
      name: normalized.name,
      encryptedSecret: this.security.encrypt(normalized.secret),
      environment: normalized.environment,
      purpose: normalized.purpose,
      status: normalized.status,
      notes: normalized.notes,
      createdAt: timestamp,
      updatedAt: timestamp,
      lastUsedAt: null
    };
    const credentials = this.store.get('credentials', []);
    credentials.push(record);
    this.store.set('credentials', credentials);
    this.recordActivity(record.id, 'created');
    return this.toPublic(record);
  }

  updateCredential(id, input) {
    const normalized = normalizeCredentialInput(input);
    const credentials = this.store.get('credentials', []);
    const index = credentials.findIndex(item => item.id === String(id));
    if (index < 0) throw new Error('Credential not found');
    credentials[index] = {
      ...credentials[index],
      providerId: normalized.providerId,
      name: normalized.name,
      encryptedSecret: this.security.encrypt(normalized.secret),
      environment: normalized.environment,
      purpose: normalized.purpose,
      status: normalized.status,
      notes: normalized.notes,
      updatedAt: this.now()
    };
    this.store.set('credentials', credentials);
    this.recordActivity(String(id), 'updated');
    return this.toPublic(credentials[index]);
  }

  deleteCredential(id) {
    const credentials = this.store.get('credentials', []);
    const next = credentials.filter(item => item.id !== String(id));
    if (next.length === credentials.length) throw new Error('Credential not found');
    this.store.set('credentials', next);
    this.recordActivity(String(id), 'deleted');
    return true;
  }

  revealCredential(id, action = 'revealed') {
    const credentials = this.store.get('credentials', []);
    const index = credentials.findIndex(item => item.id === String(id));
    if (index < 0) throw new Error('Credential not found');
    credentials[index].lastUsedAt = this.now();
    this.store.set('credentials', credentials);
    this.recordActivity(String(id), action);
    return this.security.decrypt(credentials[index].encryptedSecret);
  }

  exportBackup() {
    this.recordActivity(null, 'exported');
    return {
      schemaVersion: SCHEMA_VERSION,
      exportedAt: this.now(),
      providers: this.listProviders(),
      credentials: this.store.get('credentials', []),
      settings: this.getSettings()
    };
  }

  importBackup(payload, resolution = 'skip') {
    validateImportPayload(payload);
    const current = this.store.get('credentials', []);
    const existingIds = new Set(current.map(item => item.id));
    const incoming = payload.credentials.filter(item => item && item.id && item.encryptedSecret);
    const duplicates = incoming.filter(item => existingIds.has(item.id));
    if (duplicates.length && resolution === 'review') return { requiresReview: true, duplicates: duplicates.length };
    const kept = resolution === 'replace' ? current.filter(item => !incoming.some(next => next.id === item.id)) : current;
    const additions = resolution === 'skip' ? incoming.filter(item => !existingIds.has(item.id)) : incoming;
    this.store.set('providers', payload.providers);
    this.store.set('credentials', [...kept, ...additions]);
    this.deduplicateProviders();
    if (payload.settings) this.saveSettings(payload.settings);
    this.recordActivity(null, 'imported');
    return { imported: additions.length, duplicates: duplicates.length };
  }

  getActivity() {
    return this.store.get('activity', []);
  }

  recordActivity(credentialId, action) {
    const activity = this.store.get('activity', []);
    activity.unshift({ id: crypto.randomUUID(), credentialId, action, createdAt: this.now() });
    this.store.set('activity', activity.slice(0, 100));
  }

  getSettings() {
    return this.store.get('settings', { revealTimeoutSeconds: 10, clipboardClearSeconds: 30 });
  }

  saveSettings(input = {}) {
    const clamp = (value, fallback, min, max) => {
      const number = Number(value);
      return Number.isFinite(number) ? Math.min(max, Math.max(min, Math.round(number))) : fallback;
    };
    const settings = {
      revealTimeoutSeconds: clamp(input.revealTimeoutSeconds, 10, 5, 60),
      clipboardClearSeconds: clamp(input.clipboardClearSeconds, 30, 5, 120)
    };
    this.store.set('settings', settings);
    return settings;
  }

  toPublic(record) {
    const { encryptedSecret, ...metadata } = record;
    return { ...metadata, maskedSecret: '••••••••••••' };
  }
}

module.exports = { KeyStore };
