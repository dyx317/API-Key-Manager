const SCHEMA_VERSION = 2;

const DEFAULT_PROVIDERS = [
  { id: 'openai', name: 'OpenAI', icon: 'O', accentColor: '#111111', website: 'https://developers.openai.com/', logo: '../../assets/providers/openai.svg' },
  { id: 'anthropic', name: 'Anthropic', icon: 'A', accentColor: '#d97757', website: 'https://console.anthropic.com/', logo: '../../assets/providers/anthropic.svg' },
  { id: 'deepseek', name: 'DeepSeek', icon: 'D', accentColor: '#4d6adb', website: 'https://platform.deepseek.com/', logo: '../../assets/providers/deepseek.svg' },
  { id: 'google', name: 'Google AI', icon: 'G', accentColor: '#4285f4', website: 'https://aistudio.google.com/', logo: '../../assets/providers/google.svg' },
  { id: 'zhipu', name: '智谱 AI', icon: 'Z', accentColor: '#6d5bd0', website: 'https://open.bigmodel.cn/', logo: '../../assets/providers/zhipu.svg' }
];

const PROVIDER_PROFILES = new Map([
  ['openai', { website: 'https://developers.openai.com/', accentColor: '#111111', logo: '../../assets/providers/openai.svg' }],
  ['anthropic', { website: 'https://console.anthropic.com/', accentColor: '#d97757', logo: '../../assets/providers/anthropic.svg' }],
  ['deepseek', { website: 'https://platform.deepseek.com/', accentColor: '#4d6adb', logo: '../../assets/providers/deepseek.svg' }],
  ['google', { website: 'https://aistudio.google.com/', accentColor: '#4285f4', logo: '../../assets/providers/google.svg' }],
  ['googleai', { website: 'https://aistudio.google.com/', accentColor: '#4285f4', logo: '../../assets/providers/google.svg' }],
  ['zhipuai', { website: 'https://open.bigmodel.cn/', accentColor: '#6d5bd0', logo: '../../assets/providers/zhipu.svg' }],
  ['智谱ai', { website: 'https://open.bigmodel.cn/', accentColor: '#6d5bd0', logo: '../../assets/providers/zhipu.svg' }],
  ['openrouter', { website: 'https://openrouter.ai/', accentColor: '#5d5fef', logo: '../../assets/providers/openrouter.svg' }],
  ['agnes', { website: 'https://platform.agnes-ai.com/', accentColor: '#7557e8', logo: '../../assets/providers/agnes.svg' }],
  ['agnesai', { website: 'https://platform.agnes-ai.com/', accentColor: '#7557e8', logo: '../../assets/providers/agnes.svg' }]
]);

const ENVIRONMENTS = new Set(['development', 'staging', 'production', 'other']);
const STATUSES = new Set(['active', 'paused']);

function requiredString(value, field) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error(`${field} is required`);
  }
  return value.trim();
}

function optionalString(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function normalizeCredentialInput(input = {}) {
  const providerId = requiredString(input.providerId, 'Provider');
  const name = requiredString(input.name, 'Name');
  const secret = requiredString(input.secret, 'Secret');
  const environment = input.environment || 'development';
  const status = input.status || 'active';

  if (!ENVIRONMENTS.has(environment)) throw new Error('Unsupported environment');
  if (!STATUSES.has(status)) throw new Error('Unsupported status');

  return {
    providerId,
    name,
    secret,
    environment,
    purpose: optionalString(input.purpose),
    status,
    notes: optionalString(input.notes)
  };
}

function normalizeProviderName(value) {
  return String(value || '')
    .normalize('NFKC')
    .trim()
    .toLocaleLowerCase()
    .replace(/[\s·._-]+/g, '');
}

function normalizeWebsite(value) {
  if (!value) return '';
  let website;
  try { website = new URL(String(value).trim()); } catch { throw new Error('Invalid provider website'); }
  if (!['http:', 'https:'].includes(website.protocol)) throw new Error('Invalid provider website');
  return website.toString();
}

function normalizeProviderInput(input = {}) {
  const name = requiredString(input.name, 'Provider name');
  const accentColor = input.accentColor || '#665fda';
  if (!/^#[0-9a-f]{6}$/i.test(accentColor)) throw new Error('Invalid provider color');
  return { name, website: normalizeWebsite(input.website), accentColor: accentColor.toLowerCase() };
}

function websiteForProvider(name) {
  return suggestProvider(name).website;
}

function suggestProvider(name) {
  return { ...(PROVIDER_PROFILES.get(normalizeProviderName(name)) || {
    website: '', accentColor: '#665fda', logo: ''
  }) };
}

function validateImportPayload(payload) {
  if (!payload || typeof payload !== 'object') throw new Error('Invalid backup payload');
  if (payload.schemaVersion !== SCHEMA_VERSION) throw new Error('Unsupported schema version');
  if (!Array.isArray(payload.providers) || !Array.isArray(payload.credentials)) {
    throw new Error('Invalid backup collections');
  }
  for (const credential of payload.credentials) {
    if (!credential || typeof credential !== 'object'
      || typeof credential.id !== 'string' || !credential.id
      || typeof credential.providerId !== 'string' || !credential.providerId
      || typeof credential.name !== 'string' || !credential.name
      || typeof credential.encryptedSecret !== 'string' || !credential.encryptedSecret) {
      throw new Error('Invalid encrypted credential record');
    }
  }
  return payload;
}

module.exports = {
  SCHEMA_VERSION,
  DEFAULT_PROVIDERS,
  normalizeCredentialInput,
  normalizeProviderInput,
  normalizeProviderName,
  websiteForProvider,
  suggestProvider,
  validateImportPayload
};
