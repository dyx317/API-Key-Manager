(function exposeUtils(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.ApiKeyManagerUtils = api;
}(typeof window !== 'undefined' ? window : globalThis, () => {
  function maskSecret(secret) {
    if (typeof secret !== 'string' || secret.length < 9) return '••••••••';
    return `${secret.slice(0, 4)}••••••${secret.slice(-4)}`;
  }

  function filterCredentials(credentials, query = '', filters = {}) {
    const normalizedQuery = query.trim().toLowerCase();
    return credentials.filter(item => {
      if (filters.status && item.status !== filters.status) return false;
      if (filters.environment && item.environment !== filters.environment) return false;
      if (!normalizedQuery) return true;
      return [item.name, item.providerName, item.purpose, item.notes]
        .some(value => String(value || '').toLowerCase().includes(normalizedQuery));
    });
  }

  return { maskSecret, filterCredentials };
}));
