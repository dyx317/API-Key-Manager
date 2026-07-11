const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

test('renders a delete control for every provider card', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/renderer/app.js'), 'utf8');
  assert.match(source, /class="provider-delete"[^>]+data-action="delete-provider"/);
  assert.doesNotMatch(source, /provider\.custom\s*\?[^`]+delete-provider/);
});

test('renders provider logos and a live branding preview', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/renderer/app.js'), 'utf8');
  const html = fs.readFileSync(path.join(__dirname, '../src/renderer/index.html'), 'utf8');
  assert.match(source, /className = 'provider-logo-image'/);
  assert.match(source, /api\.suggestProvider/);
  assert.match(html, /id="providerLogoPreview"/);
  assert.match(html, /id="providerWebsitePreview"/);
});
