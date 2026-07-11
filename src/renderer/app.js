const api = window.apiKeyManager;
const { maskSecret, filterCredentials } = window.ApiKeyManagerUtils;

const state = {
  route: 'overview',
  providerId: null,
  providers: [],
  credentials: [],
  recent: [],
  activity: [],
  settings: { revealTimeoutSeconds: 10, clipboardClearSeconds: 30 },
  revealed: new Map(),
  pendingDeleteId: null
};

const elements = {
  main: document.getElementById('mainContent'),
  drawerLayer: document.getElementById('drawerLayer'),
  form: document.getElementById('credentialForm'),
  confirmLayer: document.getElementById('confirmLayer'),
  providerLayer: document.getElementById('providerLayer'),
  toastRegion: document.getElementById('toastRegion')
};

async function unwrap(promise) {
  const response = await promise;
  if (!response || !response.success) throw new Error(response?.error || '操作失败');
  return response.data;
}

function providerById(id) {
  return state.providers.find(provider => provider.id === id) || {
    id, name: '未知供应商', icon: '?', accentColor: '#7b8498'
  };
}

function decorateCredential(credential) {
  const provider = providerById(credential.providerId);
  return { ...credential, providerName: provider.name, provider };
}

function providerLogo(provider, className = 'provider-logo-image') {
  if (provider.logo) {
    return `<img class="${className}" src="${escapeHtml(provider.logo)}" alt="">`;
  }
  return escapeHtml(provider.icon || provider.name?.slice(0, 1) || '?');
}

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function formatDate(value) {
  if (!value) return '尚未使用';
  return new Intl.DateTimeFormat('zh-CN', {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
  }).format(new Date(value));
}

function environmentLabel(value) {
  return { development: '开发', staging: '预发布', production: '生产', other: '其他' }[value] || '其他';
}

function actionLabel(value) {
  return {
    created: '创建了密钥', updated: '更新了密钥', revealed: '查看了密钥', copied: '复制了密钥',
    deleted: '删除了密钥', imported: '导入了加密备份', exported: '导出了加密备份'
  }[value] || value;
}

function renderHeader(eyebrow, title, subtitle, right = '') {
  return `<div class="page-head"><div><span class="eyebrow">${eyebrow}</span><h1>${title}</h1><p>${subtitle}</p></div>${right}</div>`;
}

function emptyState(title, text, actionText = '添加第一个密钥') {
  return `<div class="empty-state"><div class="empty-symbol">◇</div><h3>${title}</h3><p>${text}</p><button class="button button-primary" data-action="add">${actionText}</button></div>`;
}

function credentialCard(credential) {
  const item = decorateCredential(credential);
  const visible = state.revealed.get(item.id);
  return `<article class="credential-card" style="--provider-color:${item.provider.accentColor}">
    <div class="credential-icon">${providerLogo(item.provider, 'credential-logo-image')}</div>
    <div class="credential-main">
      <div class="credential-title"><strong>${escapeHtml(item.name)}</strong><span class="pill ${item.status === 'paused' ? 'paused' : ''}"><i class="status-dot ${item.status === 'paused' ? 'paused' : ''}"></i>${item.status === 'active' ? '有效' : '已停用'}</span></div>
      <div class="credential-meta"><span>${escapeHtml(item.provider.name)}</span><span>·</span><span>${environmentLabel(item.environment)}</span><span>·</span><span>${formatDate(item.lastUsedAt)}</span></div>
      <div class="credential-secret">${visible ? escapeHtml(maskSecret(visible)) : escapeHtml(item.maskedSecret)}</div>
    </div>
    <div class="card-actions">
      <button class="mini-button" type="button" data-action="reveal" data-id="${item.id}" title="短暂显示">◉</button>
      <button class="mini-button" type="button" data-action="copy" data-id="${item.id}" title="复制">▣</button>
      <button class="mini-button" type="button" data-action="edit" data-id="${item.id}" title="编辑">✎</button>
      <button class="mini-button" type="button" data-action="delete" data-id="${item.id}" title="删除">×</button>
    </div>
  </article>`;
}

function renderOverview() {
  const active = state.credentials.filter(item => item.status === 'active').length;
  const paused = state.credentials.length - active;
  const providerCards = state.providers.map(provider => {
    const credentials = state.credentials.filter(item => item.providerId === provider.id);
    const pausedCount = credentials.filter(item => item.status === 'paused').length;
    return `<article class="provider-card" data-id="${provider.id}" style="--provider-color:${provider.accentColor}">
      <button class="provider-open" type="button" data-action="provider" data-id="${provider.id}">
        <span class="provider-top"><span class="provider-logo">${providerLogo(provider)}</span><span class="card-arrow">↗</span></span>
        <h3>${escapeHtml(provider.name)}</h3><p>${credentials.length} 个凭据</p>
        <span class="provider-status ${pausedCount ? 'warning' : ''}">${pausedCount ? `${pausedCount} 个需要关注` : `${credentials.filter(item => item.status === 'active').length} 个有效凭据`} →</span>
      </button>
      <div class="provider-links">${provider.website ? `<button class="provider-link" type="button" data-action="website" data-id="${provider.id}">访问官网 ↗</button>` : '<span></span>'}<button class="provider-delete" data-action="delete-provider" data-id="${provider.id}" type="button" title="删除供应商" aria-label="删除供应商 ${escapeHtml(provider.name)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6l1 2h4v2H4V5h4l1-2Zm-2 6h10l-1 11H8L7 9Zm3 2v7h2v-7h-2Zm4 0v7h2v-7h-2Z"/></svg></button></div>
    </article>`;
  }).join('');
  const recent = state.recent.length
    ? `<div class="recent-grid">${state.recent.map(credentialCard).join('')}</div>`
    : emptyState('还没有最近使用记录', '复制或查看密钥后，它会出现在这里。');

  elements.main.innerHTML = `<div class="content-wrap">
    ${renderHeader('LOCAL CREDENTIAL VAULT', '你的服务供应商', '所有 API Key 都在本机加密保存，并按供应商清晰归档。', `<label class="search-box"><span>⌕</span><input id="overviewSearch" type="search" placeholder="搜索供应商或密钥"></label>`)}
    <section class="summary-strip" aria-label="凭据概览">
      <article class="summary-card primary"><span>全部密钥</span><strong>${state.credentials.length}</strong><small>保存在这台设备</small></article>
      <article class="summary-card"><span>有效</span><strong>${active}</strong><small>可随时使用</small></article>
      <article class="summary-card"><span>已停用</span><strong>${paused}</strong><small>${paused ? '建议检查' : '状态良好'}</small></article>
      <article class="summary-card"><span>供应商</span><strong>${state.providers.length}</strong><small>已建立分类</small></article>
    </section>
    <section><div class="section-heading"><div><h2>快速访问</h2><p>最近复制或查看的凭据</p></div><button class="text-button" data-route="keys">查看全部 →</button></div>${recent}</section>
    <section style="margin-top:36px"><div class="section-heading"><div><h2>供应商</h2><p>选择供应商以查看和管理对应密钥</p></div><button class="button button-secondary" type="button" data-action="add-provider">＋ 自定义供应商</button></div><div class="provider-grid" id="providerGrid">${providerCards}</div></section>
  </div>`;
  document.getElementById('overviewSearch').addEventListener('input', event => {
    const query = event.target.value.toLowerCase();
    document.querySelectorAll('.provider-card').forEach(card => {
      const provider = providerById(card.dataset.id);
      const credentials = state.credentials.filter(item => item.providerId === provider.id);
      const matches = provider.name.toLowerCase().includes(query)
        || credentials.some(item => item.name.toLowerCase().includes(query));
      card.hidden = !matches;
    });
  });
}

function credentialRows(credentials) {
  if (!credentials.length) return emptyState('没有匹配的密钥', '调整筛选条件，或创建新的 API Key。');
  return `<div class="credential-list"><div class="credential-row head"><span>凭据</span><span>供应商</span><span>密钥</span><span>环境</span><span>状态</span><span>操作</span></div>${credentials.map(credential => {
    const item = decorateCredential(credential);
    const visible = state.revealed.get(item.id);
    return `<article class="credential-row"><div class="row-name"><span class="credential-icon" style="--provider-color:${item.provider.accentColor}">${escapeHtml(item.provider.icon)}</span><span><strong>${escapeHtml(item.name)}</strong><small class="row-secondary">${escapeHtml(item.purpose || '未填写用途')}</small></span></div><span class="row-secondary">${escapeHtml(item.provider.name)}</span><code class="row-secondary">${visible ? escapeHtml(maskSecret(visible)) : escapeHtml(item.maskedSecret)}</code><span class="row-secondary">${environmentLabel(item.environment)}</span><span class="pill ${item.status === 'paused' ? 'paused' : ''}"><i class="status-dot ${item.status === 'paused' ? 'paused' : ''}"></i>${item.status === 'active' ? '有效' : '停用'}</span><div class="card-actions"><button class="mini-button" data-action="reveal" data-id="${item.id}" title="显示">◉</button><button class="mini-button" data-action="copy" data-id="${item.id}" title="复制">▣</button><button class="mini-button" data-action="edit" data-id="${item.id}" title="编辑">✎</button><button class="mini-button" data-action="delete" data-id="${item.id}" title="删除">×</button></div></article>`;
  }).join('')}</div>`;
}

function renderKeys() {
  const selectedProvider = state.providerId ? providerById(state.providerId) : null;
  const base = state.credentials.filter(item => !selectedProvider || item.providerId === selectedProvider.id);
  elements.main.innerHTML = `<div class="content-wrap">
    ${renderHeader('CREDENTIALS', selectedProvider ? selectedProvider.name : '全部密钥', selectedProvider ? `管理 ${selectedProvider.name} 的所有 API Key。` : '跨供应商搜索、筛选和管理本机凭据。')}
    <div class="toolbar"><label class="search-box"><span>⌕</span><input id="keySearch" type="search" placeholder="搜索名称、用途或备注"></label><select class="filter-select" id="statusFilter"><option value="">全部状态</option><option value="active">有效</option><option value="paused">已停用</option></select><select class="filter-select" id="environmentFilter"><option value="">全部环境</option><option value="development">开发</option><option value="staging">预发布</option><option value="production">生产</option><option value="other">其他</option></select></div>
    <div id="credentialRows">${credentialRows(base)}</div>
  </div>`;
  const update = () => {
    const filtered = filterCredentials(base.map(decorateCredential), document.getElementById('keySearch').value, {
      status: document.getElementById('statusFilter').value,
      environment: document.getElementById('environmentFilter').value
    });
    document.getElementById('credentialRows').innerHTML = credentialRows(filtered);
  };
  ['keySearch', 'statusFilter', 'environmentFilter'].forEach(id => document.getElementById(id).addEventListener('input', update));
}

function renderActivity() {
  const entries = state.activity.length ? `<div class="activity-list">${state.activity.map(item => {
    const credential = state.credentials.find(value => value.id === item.credentialId);
    return `<article class="activity-item"><span class="activity-symbol">${item.action === 'copied' ? '▣' : item.action === 'deleted' ? '×' : '◇'}</span><p><strong>${actionLabel(item.action)}</strong><br><small>${escapeHtml(credential?.name || '应用数据')}</small></p><small>${formatDate(item.createdAt)}</small></article>`;
  }).join('')}</div>` : emptyState('暂无活动记录', '创建、查看或复制密钥后会记录不含敏感信息的本地活动。');
  elements.main.innerHTML = `<div class="content-wrap">${renderHeader('LOCAL ACTIVITY', '活动记录', '仅记录操作类型与时间，不记录任何密钥内容。')}${entries}</div>`;
}

function renderSettings() {
  elements.main.innerHTML = `<div class="content-wrap">${renderHeader('PREFERENCES', '安全设置', '控制临时显示和剪贴板自动清理时间。')}<form class="settings-card" id="settingsForm"><div class="settings-row"><div><h3>密钥显示时长</h3><p>到期后自动重新遮罩。</p></div><input class="number-input" id="revealTimeout" type="number" min="5" max="60" value="${state.settings.revealTimeoutSeconds}" aria-label="密钥显示秒数"></div><div class="settings-row"><div><h3>剪贴板清理时间</h3><p>仅当剪贴板仍包含复制的密钥时清理。</p></div><input class="number-input" id="clipboardTimeout" type="number" min="5" max="120" value="${state.settings.clipboardClearSeconds}" aria-label="剪贴板清理秒数"></div><div style="display:flex;justify-content:flex-end;margin-top:20px"><button class="button button-primary" type="submit">保存设置</button></div></form></div>`;
  document.getElementById('settingsForm').addEventListener('submit', saveSettings);
}

function render() {
  document.querySelectorAll('.nav-item').forEach(item => item.classList.toggle('active', item.dataset.route === state.route));
  if (state.route === 'overview') renderOverview();
  if (state.route === 'keys') renderKeys();
  if (state.route === 'activity') renderActivity();
  if (state.route === 'settings') renderSettings();
  elements.main.focus({ preventScroll: true });
}

async function refresh() {
  const dashboard = await unwrap(api.getDashboard());
  state.providers = dashboard.providers;
  state.credentials = dashboard.credentials;
  state.recent = dashboard.recent;
  state.activity = dashboard.activity;
}

function navigate(route, providerId = null) {
  state.route = route;
  state.providerId = providerId;
  render();
}

function populateProviders(selectedId) {
  const select = document.getElementById('providerId');
  select.innerHTML = state.providers.map(provider => `<option value="${provider.id}">${escapeHtml(provider.name)}</option>`).join('');
  select.value = selectedId || state.providerId || state.providers[0]?.id || '';
}

async function openDrawer(credential = null) {
  elements.form.reset();
  populateProviders(credential?.providerId);
  document.getElementById('credentialId').value = credential?.id || '';
  document.getElementById('drawerTitle').textContent = credential ? '编辑 API Key' : '添加 API Key';
  if (credential) {
    const secret = await unwrap(api.revealCredential(credential.id));
    document.getElementById('credentialName').value = credential.name;
    document.getElementById('credentialSecret').value = secret;
    document.getElementById('credentialEnvironment').value = credential.environment;
    document.getElementById('credentialStatus').value = credential.status;
    document.getElementById('credentialPurpose').value = credential.purpose || '';
    document.getElementById('credentialNotes').value = credential.notes || '';
  }
  elements.drawerLayer.classList.add('open');
  elements.drawerLayer.setAttribute('aria-hidden', 'false');
  setTimeout(() => document.getElementById('credentialName').focus(), 80);
}

function closeDrawer() {
  elements.drawerLayer.classList.remove('open');
  elements.drawerLayer.setAttribute('aria-hidden', 'true');
  elements.form.reset();
  document.getElementById('credentialSecret').type = 'password';
}

async function submitCredential(event) {
  event.preventDefault();
  const payload = {
    id: document.getElementById('credentialId').value || undefined,
    providerId: document.getElementById('providerId').value,
    name: document.getElementById('credentialName').value,
    secret: document.getElementById('credentialSecret').value,
    environment: document.getElementById('credentialEnvironment').value,
    status: document.getElementById('credentialStatus').value,
    purpose: document.getElementById('credentialPurpose').value,
    notes: document.getElementById('credentialNotes').value
  };
  try {
    await unwrap(api.saveCredential(payload));
    closeDrawer();
    await refresh();
    render();
    toast(payload.id ? '密钥已更新' : '密钥已保存');
  } catch (error) { toast(error.message, true); }
}

async function revealCredential(id) {
  try {
    const secret = await unwrap(api.revealCredential(id));
    state.revealed.set(id, secret);
    render();
    setTimeout(() => { state.revealed.delete(id); render(); }, state.settings.revealTimeoutSeconds * 1000);
  } catch (error) { toast(error.message, true); }
}

async function copyCredential(id) {
  try {
    await unwrap(api.copyCredential(id));
    await refresh();
    render();
    toast(`密钥已复制，将在 ${state.settings.clipboardClearSeconds} 秒后尝试清理`);
  } catch (error) { toast(error.message, true); }
}

function askDelete(id) {
  const credential = state.credentials.find(item => item.id === id);
  state.pendingDeleteId = id;
  document.getElementById('confirmMessage').textContent = `“${credential?.name || '此密钥'}”将从本机永久删除，此操作无法撤销。`;
  elements.confirmLayer.classList.add('open');
  elements.confirmLayer.setAttribute('aria-hidden', 'false');
}

function closeConfirm() {
  state.pendingDeleteId = null;
  elements.confirmLayer.classList.remove('open');
  elements.confirmLayer.setAttribute('aria-hidden', 'true');
}

function openProviderDialog() {
  document.getElementById('providerForm').reset();
  document.getElementById('providerColor').value = '#665fda';
  document.getElementById('providerWebsite').dataset.autoValue = '';
  updateProviderPreview({ website: '', accentColor: '#665fda', logo: '' });
  elements.providerLayer.classList.add('open');
  elements.providerLayer.setAttribute('aria-hidden', 'false');
  setTimeout(() => document.getElementById('providerName').focus(), 60);
}

function updateProviderPreview(suggestion) {
  const name = document.getElementById('providerName').value.trim();
  const website = document.getElementById('providerWebsite').value.trim();
  const color = suggestion.accentColor || document.getElementById('providerColor').value || '#665fda';
  const preview = document.getElementById('providerBrandPreview');
  const image = document.getElementById('providerLogoImage');
  const fallback = document.getElementById('providerLogoFallback');
  preview.style.setProperty('--preview-color', color);
  document.getElementById('providerNamePreview').textContent = name || '新供应商';
  document.getElementById('providerWebsitePreview').textContent = website || '未匹配官网，可手动填写';
  if (suggestion.logo) {
    image.src = suggestion.logo;
    image.hidden = false;
    fallback.hidden = true;
  } else {
    image.removeAttribute('src');
    image.hidden = true;
    fallback.hidden = false;
    fallback.textContent = (name || '?').slice(0, 1).toUpperCase();
  }
}

let providerSuggestionRequest = 0;
async function updateProviderSuggestion() {
  const request = ++providerSuggestionRequest;
  const name = document.getElementById('providerName').value;
  try {
    const suggestion = await unwrap(api.suggestProvider(name));
    if (request !== providerSuggestionRequest) return;
    const websiteInput = document.getElementById('providerWebsite');
    const colorInput = document.getElementById('providerColor');
    const previousAutoValue = websiteInput.dataset.autoValue || '';
    if (!websiteInput.value || websiteInput.value === previousAutoValue) {
      websiteInput.value = suggestion.website;
      websiteInput.dataset.autoValue = suggestion.website;
    }
    colorInput.value = suggestion.accentColor;
    updateProviderPreview(suggestion);
  } catch (error) { toast(error.message, true); }
}

function closeProviderDialog() {
  elements.providerLayer.classList.remove('open');
  elements.providerLayer.setAttribute('aria-hidden', 'true');
  document.getElementById('providerForm').reset();
}

async function submitProvider(event) {
  event.preventDefault();
  try {
    await unwrap(api.createProvider({
      name: document.getElementById('providerName').value,
      website: document.getElementById('providerWebsite').value,
      accentColor: document.getElementById('providerColor').value
    }));
    closeProviderDialog();
    await refresh();
    render();
    toast('供应商已添加');
  } catch (error) { toast(error.message, true); }
}

async function deleteProvider(id) {
  const provider = providerById(id);
  if (!window.confirm(`确定删除供应商“${provider.name}”吗？仅空供应商可以删除。`)) return;
  try {
    await unwrap(api.deleteProvider(id));
    await refresh();
    render();
    toast('供应商已删除');
  } catch (error) { toast(error.message === 'Provider still has credentials' ? '请先移动或删除该供应商下的密钥' : error.message, true); }
}

async function openProviderWebsite(id) {
  try { await unwrap(api.openProviderWebsite(id)); }
  catch (error) { toast(error.message, true); }
}

async function confirmDelete() {
  if (!state.pendingDeleteId) return;
  try {
    await unwrap(api.deleteCredential(state.pendingDeleteId));
    closeConfirm();
    await refresh();
    render();
    toast('密钥已删除');
  } catch (error) { toast(error.message, true); }
}

async function exportBackup() {
  try {
    const result = await unwrap(api.exportBackup());
    if (!result.canceled) { await refresh(); render(); toast('加密备份已导出'); }
  } catch (error) { toast(error.message, true); }
}

async function importBackup(resolution = 'review') {
  try {
    const result = await unwrap(api.importBackup(resolution));
    if (result.canceled) return;
    if (result.requiresReview) {
      const replace = window.confirm(`发现 ${result.duplicates} 个重复凭据。确定要用备份内容覆盖吗？`);
      if (replace) return importBackup('replace');
      return;
    }
    await refresh(); render(); toast(`已导入 ${result.imported || 0} 个凭据`);
  } catch (error) { toast(error.message, true); }
}

async function saveSettings(event) {
  event.preventDefault();
  try {
    state.settings = await unwrap(api.saveSettings({
      revealTimeoutSeconds: document.getElementById('revealTimeout').value,
      clipboardClearSeconds: document.getElementById('clipboardTimeout').value
    }));
    render(); toast('安全设置已保存');
  } catch (error) { toast(error.message, true); }
}

function toast(message, error = false) {
  const node = document.createElement('div');
  node.className = `toast${error ? ' error' : ''}`;
  node.textContent = message;
  elements.toastRegion.appendChild(node);
  setTimeout(() => node.remove(), 3200);
}

document.addEventListener('click', async event => {
  const routeButton = event.target.closest('[data-route]');
  if (routeButton) return navigate(routeButton.dataset.route);
  const actionButton = event.target.closest('[data-action]');
  if (!actionButton) return;
  const { action, id } = actionButton.dataset;
  if (action === 'add') openDrawer();
  if (action === 'add-provider') openProviderDialog();
  if (action === 'provider') navigate('keys', id);
  if (action === 'website') openProviderWebsite(id);
  if (action === 'delete-provider') deleteProvider(id);
  if (action === 'reveal') revealCredential(id);
  if (action === 'copy') copyCredential(id);
  if (action === 'edit') openDrawer(state.credentials.find(item => item.id === id));
  if (action === 'delete') askDelete(id);
});

document.getElementById('addKeyButton').addEventListener('click', () => openDrawer());
document.getElementById('drawerClose').addEventListener('click', closeDrawer);
document.getElementById('drawerBackdrop').addEventListener('click', closeDrawer);
document.getElementById('cancelForm').addEventListener('click', closeDrawer);
document.getElementById('credentialForm').addEventListener('submit', submitCredential);
document.getElementById('confirmCancel').addEventListener('click', closeConfirm);
document.getElementById('confirmDelete').addEventListener('click', confirmDelete);
document.getElementById('providerForm').addEventListener('submit', submitProvider);
document.getElementById('providerDialogClose').addEventListener('click', closeProviderDialog);
document.getElementById('providerDialogCancel').addEventListener('click', closeProviderDialog);
document.getElementById('providerName').addEventListener('input', updateProviderSuggestion);
document.getElementById('providerWebsite').addEventListener('input', () => updateProviderPreview({
  website: document.getElementById('providerWebsite').value,
  accentColor: document.getElementById('providerColor').value,
  logo: document.getElementById('providerLogoImage').getAttribute('src') || ''
}));
document.getElementById('providerColor').addEventListener('input', () => updateProviderPreview({
  website: document.getElementById('providerWebsite').value,
  accentColor: document.getElementById('providerColor').value,
  logo: document.getElementById('providerLogoImage').getAttribute('src') || ''
}));
document.getElementById('exportButton').addEventListener('click', exportBackup);
document.getElementById('importButton').addEventListener('click', () => importBackup());
document.getElementById('toggleFormSecret').addEventListener('click', event => {
  const input = document.getElementById('credentialSecret');
  input.type = input.type === 'password' ? 'text' : 'password';
  event.target.textContent = input.type === 'password' ? '显示' : '隐藏';
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') { closeDrawer(); closeConfirm(); closeProviderDialog(); }
});

(async function initialize() {
  try {
    state.settings = await unwrap(api.getSettings());
    await refresh();
    render();
  } catch (error) {
    elements.main.innerHTML = `<div class="content-wrap">${emptyState('无法打开本地凭据库', escapeHtml(error.message), '重试')}</div>`;
    toast(error.message, true);
  }
}());
