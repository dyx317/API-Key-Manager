# API Key Manager Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a secure Provider Gallery-style Electron desktop application that encrypts locally persisted API keys and supports complete credential management.

**Architecture:** Keep Electron's main process as the trusted boundary for persistence, encryption, native dialogs, and clipboard operations. Expose an allowlisted API through a context-isolated preload script, while a modular vanilla JavaScript renderer owns views and transient UI state.

**Tech Stack:** Electron 28, electron-store 8, Node.js built-in test runner, HTML, CSS, vanilla JavaScript

## Global Constraints

- Prioritize Windows 10 and Windows 11 while preserving portable Electron structure.
- Use Electron `safeStorage`; do not add a separate master password.
- Never persist, log, export, or record plaintext API keys.
- Disable `nodeIntegration` and enable `contextIsolation`.
- Use Provider Gallery as the default overview.
- Keep the renderer free of Node.js and direct filesystem access.
- Do not perform Git operations unless the user explicitly requests them.

---

## File Map

- `main.js`: Application lifecycle and trusted service composition.
- `preload.js`: Allowlisted renderer API exposed through `contextBridge`.
- `src/main/key-store.js`: Schema, migration, credential persistence, and queries.
- `src/main/security.js`: `safeStorage` encryption/decryption adapter.
- `src/main/ipc.js`: IPC channel constants, payload validation, and handlers.
- `src/renderer/index.html`: Semantic application shell and dialogs/drawers.
- `src/renderer/styles.css`: Provider Gallery visual system and responsive behavior.
- `src/renderer/app.js`: Renderer state, routing, rendering, forms, and feedback.
- `tests/key-store.test.js`: Persistence, migration, filtering, and duplicate behavior.
- `tests/ipc-validation.test.js`: IPC payload validation tests.
- `tests/renderer-utils.test.js`: Pure renderer filtering/masking helpers.
- `test-app.js`: Startup structure and security configuration smoke checks.
- `README.md`: Accurate setup, security, backup, and project documentation.

### Task 1: Add Test Harness and Data Contracts

**Files:**
- Modify: `package.json`
- Create: `src/main/contracts.js`
- Create: `tests/contracts.test.js`

**Interfaces:**
- Produces: `SCHEMA_VERSION`, `DEFAULT_PROVIDERS`, `normalizeCredentialInput(input)`, `validateImportPayload(payload)`.

- [ ] **Step 1: Write failing contract tests**

```javascript
const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizeCredentialInput, validateImportPayload } = require('../src/main/contracts');

test('normalizes a valid credential input', () => {
  assert.deepEqual(normalizeCredentialInput({
    providerId: 'openai', name: 'Production', secret: 'sk-live', environment: 'production'
  }), {
    providerId: 'openai', name: 'Production', secret: 'sk-live', environment: 'production',
    purpose: '', status: 'active', notes: ''
  });
});

test('rejects imports without a supported schema version', () => {
  assert.throws(() => validateImportPayload({ schemaVersion: 99 }), /unsupported/i);
});
```

- [ ] **Step 2: Run the focused test and verify failure**

Run: `node --test tests/contracts.test.js`

Expected: FAIL because `src/main/contracts.js` does not exist.

- [ ] **Step 3: Implement strict contracts**

Implement trimmed required strings for `providerId`, `name`, and `secret`; allow environments `development`, `staging`, `production`, and `other`; allow statuses `active` and `paused`; validate import objects before mutation.

- [ ] **Step 4: Add the test command and verify**

Set `package.json` scripts to include `"test": "node --test tests/*.test.js"` and run `npm test`.

Expected: PASS.

### Task 2: Build Encryption and Persistent Store

**Files:**
- Create: `src/main/security.js`
- Create: `src/main/key-store.js`
- Create: `tests/key-store.test.js`

**Interfaces:**
- Consumes: `SCHEMA_VERSION`, `DEFAULT_PROVIDERS`, and contract validators.
- Produces: `createSecurityAdapter(safeStorage)`, `KeyStore`, `KeyStore.listProviders()`, `KeyStore.listCredentials(filters)`, `KeyStore.createCredential(input)`, `KeyStore.updateCredential(id, input)`, `KeyStore.deleteCredential(id)`, `KeyStore.revealCredential(id)`, `KeyStore.exportBackup()`, and `KeyStore.importBackup(payload)`.

- [ ] **Step 1: Write failing store tests with injected fakes**

Use an in-memory store implementing `get(key, fallback)` and `set(key, value)`, plus a reversible fake security adapter. Verify created records contain `encryptedSecret` but no `secret`, reveal returns plaintext only on request, and deleting an unknown ID reports a typed error.

- [ ] **Step 2: Run store tests and verify failure**

Run: `node --test tests/key-store.test.js`

Expected: FAIL because the store modules do not exist.

- [ ] **Step 3: Implement encryption adapter and schema-aware store**

Encode `safeStorage.encryptString(secret)` as base64 and decode before `safeStorage.decryptString(buffer)`. Keep provider and activity metadata free of secrets. Store complete arrays atomically through electron-store.

- [ ] **Step 4: Implement legacy migration and backup behavior**

Detect records with `apiKey` or `secret`, validate each record, encrypt all records, then replace the dataset and update `schemaVersion`. Export only encrypted records. Validate the full import payload and duplicate review result before writing.

- [ ] **Step 5: Verify store behavior**

Run: `node --test tests/key-store.test.js`

Expected: PASS for CRUD, migration, export validation, and non-destructive import failure.

### Task 3: Secure the Electron Boundary

**Files:**
- Create: `src/main/ipc.js`
- Create: `tests/ipc-validation.test.js`
- Create: `preload.js`
- Modify: `main.js`

**Interfaces:**
- Consumes: `KeyStore` and contract validators.
- Produces: `registerIpcHandlers({ ipcMain, dialog, clipboard, keyStore })` and `window.apiKeyManager` methods `getDashboard`, `listCredentials`, `saveCredential`, `deleteCredential`, `revealCredential`, `copyCredential`, `importBackup`, `exportBackup`, `getSettings`, and `saveSettings`.

- [ ] **Step 1: Write failing IPC validation tests**

Verify unsupported actions, malformed IDs, missing required fields, and non-object settings are rejected before reaching the store.

- [ ] **Step 2: Run IPC tests and verify failure**

Run: `node --test tests/ipc-validation.test.js`

Expected: FAIL because IPC validators do not exist.

- [ ] **Step 3: Implement handlers and preload allowlist**

Register named `api-key-manager:*` channels. Keep native dialogs and clipboard access in the main process. For clipboard cleanup, clear only when the clipboard still equals the copied secret.

- [ ] **Step 4: Harden BrowserWindow configuration**

Set `preload: path.join(__dirname, 'preload.js')`, `nodeIntegration: false`, `contextIsolation: true`, and remove `enableRemoteModule`. Load `src/renderer/index.html`.

- [ ] **Step 5: Verify IPC and configuration**

Run: `node --test tests/ipc-validation.test.js`

Expected: PASS.

### Task 4: Build Provider Gallery Renderer

**Files:**
- Create: `src/renderer/index.html`
- Create: `src/renderer/styles.css`
- Create: `src/renderer/app.js`
- Create: `src/renderer/utils.js`
- Create: `tests/renderer-utils.test.js`

**Interfaces:**
- Consumes: `window.apiKeyManager` preload API.
- Produces: pure `maskSecret(secret)`, `filterCredentials(credentials, query, filters)`, and browser application bootstrap.

- [ ] **Step 1: Write failing utility tests**

Test masking short and long secrets, case-insensitive search over name/provider/purpose/notes, and combined status/environment filtering.

- [ ] **Step 2: Run renderer utility tests and verify failure**

Run: `node --test tests/renderer-utils.test.js`

Expected: FAIL because renderer utilities do not exist.

- [ ] **Step 3: Implement semantic application shell**

Create top navigation, overview, provider gallery, recent credentials, All Keys view, activity view, settings view, right-side credential drawer, delete confirmation, import review, and toast region.

- [ ] **Step 4: Implement the selected visual system**

Use warm white surfaces, graphite text, soft neutral borders, provider accent tokens, restrained shadows, rounded cards, three-to-two-to-one-column responsive gallery, visible focus rings, and reduced-motion media queries.

- [ ] **Step 5: Implement renderer state and interactions**

Render data from preload APIs, route between views without page reload, handle search and filters, scope Add Key from provider cards, remask revealed secrets after timeout, and keep secret values out of long-lived state.

- [ ] **Step 6: Verify utilities**

Run: `node --test tests/renderer-utils.test.js`

Expected: PASS.

### Task 5: Complete Import, Export, Activity, and Settings

**Files:**
- Modify: `src/main/key-store.js`
- Modify: `src/main/ipc.js`
- Modify: `src/renderer/app.js`
- Modify: `src/renderer/index.html`

**Interfaces:**
- Consumes: backup validation, dialog handlers, and renderer shell.
- Produces: encrypted backup restore flow, duplicate review, activity feed, reveal timeout setting, and clipboard cleanup setting.

- [ ] **Step 1: Extend tests for backup and settings behavior**

Verify export contains `schemaVersion` and no plaintext fields, invalid imports do not mutate state, duplicate imports require a resolution, and timeout settings remain inside supported numeric bounds.

- [ ] **Step 2: Run focused tests and verify failure**

Run: `node --test tests/key-store.test.js tests/ipc-validation.test.js`

Expected: FAIL on the new assertions.

- [ ] **Step 3: Implement native file flows and duplicate review**

Use native open/save dialogs in the main process, parse and validate before mutation, and return a duplicate summary for renderer confirmation.

- [ ] **Step 4: Implement activity and settings views**

Record create, edit, copy, reveal, pause, delete, import, and export actions without secret values. Allow reveal and clipboard cleanup timeouts within validated bounds.

- [ ] **Step 5: Verify focused tests**

Run: `node --test tests/key-store.test.js tests/ipc-validation.test.js`

Expected: PASS.

### Task 6: Documentation and End-to-End Verification

**Files:**
- Modify: `README.md`
- Modify: `test-app.js`
- Modify: `.gitignore`
- Modify: `package.json`

**Interfaces:**
- Consumes: the completed application.
- Produces: accurate user documentation and repeatable verification commands.

- [ ] **Step 1: Rewrite the smoke test**

Check required files exist, BrowserWindow security flags are present, preload uses `contextBridge`, renderer does not call `require`, package metadata is valid, and no known plaintext fixture is present in application source.

- [ ] **Step 2: Run the smoke test and resolve only redesign failures**

Run: `node test-app.js`

Expected: all security, structure, and package checks report PASS.

- [ ] **Step 3: Update documentation and ignore generated files**

Document installation, start/test/build commands, Provider Gallery workflow, `safeStorage` limitations, encrypted backup behavior, migration, and project structure. Add `.superpowers/` to `.gitignore`.

- [ ] **Step 4: Run full verification**

Run: `npm test`

Expected: all Node tests pass.

Run: `node test-app.js`

Expected: all smoke checks pass.

Run: `npm start`

Expected: Electron opens the Provider Gallery without renderer console errors or mojibake.

- [ ] **Step 5: Run packaging verification**

Run: `npm run build`

Expected: electron-builder produces a Windows installer in `dist` without application-source errors.
