# API Key Manager Electron Redesign

## 1. Objective

Redesign the existing API Key Manager as a secure, modern Electron desktop application for Windows 10 and Windows 11. The application uses a bright Provider Gallery interface, keeps common credential actions immediately accessible, and encrypts API keys before they are persisted locally.

## 2. Scope

The first release includes:

- Provider gallery overview
- API key creation, reading, editing, deletion, search, filtering, and copying
- Temporary secret reveal with automatic remasking
- Encrypted backup export and validated import
- Status, purpose, environment, and notes metadata
- Recently used credentials and local activity feedback
- Migration of existing plaintext records to encrypted storage

Cloud synchronization, team collaboration, account login, remote health checks, and automatic key rotation are outside this release.

## 3. Product Direction

### 3.1 Audience

The product is for developers who manage credentials for several AI and API providers on one personal computer.

### 3.2 Primary Job

The primary job is to locate, inspect, and copy the correct API key quickly without exposing credentials unnecessarily.

### 3.3 Visual Direction

Use the selected **Provider Gallery** direction:

- Warm white application background
- Soft neutral borders and restrained shadows
- Dark graphite typography
- Provider-specific accent colors used only for identity and status
- Rounded cards with compact, clearly labeled content
- Friendly visual tone without reducing desktop-tool information density

The memorable design element is the provider gallery: every provider is represented as a distinct card that acts as the main navigation entry into its credentials.

## 4. Information Architecture

### 4.1 Top Navigation

- Brand
- Overview
- All keys
- Activity
- Settings
- Add key action

### 4.2 Overview

The overview contains:

- Page title and short storage status message
- Search entry
- Provider card grid
- Recently used credentials
- Attention items when credentials are paused or migration/import actions fail

Each provider card displays its icon, credential count, active count, and any paused-key warning.

### 4.3 Provider Detail

Selecting a provider opens a focused credential view with:

- Provider identity and summary
- Search
- Status, environment, and purpose filters
- Credential cards or compact rows
- Add key action scoped to the selected provider

### 4.4 All Keys

The All Keys view supports cross-provider search and filtering. It uses a compact list rather than repeating the gallery.

### 4.5 Add and Edit Flow

Create and edit forms open in a right-side drawer so the current context remains visible. Fields are:

- Provider
- Credential name
- API key
- Environment
- Purpose
- Status
- Notes

Required fields are validated before submitting. Successful actions use the same vocabulary as their initiating controls.

## 5. Interaction Design

- API keys are masked by default.
- Reveal is explicit and lasts only a short period before automatic remasking.
- Copy is available from each credential and records a local activity entry.
- The clipboard is cleared after a configurable delay when it still contains the copied secret.
- Delete requires confirmation and identifies the credential being deleted.
- Empty states explain the next available action.
- Keyboard focus is visible on every interactive control.
- Reduced-motion preferences disable nonessential transitions.
- Narrow windows collapse navigation and reduce the gallery from three columns to two or one.

## 6. Application Architecture

Use modular vanilla Electron rather than introducing a frontend framework.

### 6.1 Main Process

`main.js` owns:

- Application and window lifecycle
- IPC handler registration
- Native dialogs
- Encryption and decryption through Electron `safeStorage`
- Access to the persistent store

The BrowserWindow disables `nodeIntegration`, enables `contextIsolation`, and loads a preload script.

### 6.2 Preload Boundary

`preload.js` exposes a small allowlisted API through `contextBridge`. The renderer cannot access Node.js, Electron internals, or the filesystem directly.

The exposed API covers:

- Listing providers and credential metadata
- Creating and updating credentials
- Revealing and copying a credential
- Deleting credentials
- Importing and exporting backups
- Reading recent activity and application settings

### 6.3 Data Service

`src/services/key-store.js` owns schema validation, migration, persistence, and metadata queries. Encryption remains in the trusted main-process boundary.

### 6.4 Renderer

`src/renderer/index.html`, `src/renderer/app.js`, and `src/renderer/styles.css` own presentation, local view state, filtering, drawers, confirmations, and accessibility behavior.

## 7. Data Model

### 7.1 Provider

- `id`
- `name`
- `icon`
- `accentColor`
- `createdAt`

### 7.2 Credential

- `id`
- `providerId`
- `name`
- `encryptedSecret`
- `environment`
- `purpose`
- `status`
- `notes`
- `createdAt`
- `updatedAt`
- `lastUsedAt`

Plaintext secrets are never written to the persistent store after migration.

### 7.3 Activity Entry

- `id`
- `credentialId`
- `action`
- `createdAt`

Activity records never contain secret values.

## 8. Security Model

- Persist secrets using `safeStorage.encryptString()` output encoded for storage.
- Decrypt only after an explicit reveal or copy request.
- Return plaintext to the renderer only when necessary for a user-requested action.
- Never include secrets in logs, activity entries, error messages, or analytics.
- Restrict IPC calls to known channels and validate every payload in the main process.
- Keep context isolation enabled and Node integration disabled.
- Clear revealed values from renderer state when the reveal timeout expires or the view closes.
- Export encrypted backups with a schema version and integrity-check metadata.

Electron `safeStorage` protects data using operating-system facilities. It does not provide a separate application master password in this release.

## 9. Migration and Backup

### 9.1 Plaintext Migration

On startup, the data service checks the schema version. For a legacy plaintext record it:

1. Validates required fields.
2. Encrypts the secret in the main process.
3. Builds the new credential record.
4. Writes the complete migrated dataset atomically.
5. Marks the schema version only after the write succeeds.

If migration fails, the original data remains unchanged and the application displays a recoverable error.

### 9.2 Export

Exports contain encrypted credential records, provider metadata, settings required for restore, an export timestamp, and a schema version. Plaintext export is not offered.

### 9.3 Import

Import validates the schema before changing local data. Duplicate credentials are resolved by a review step rather than silently overwriting records. A failed import leaves the existing store unchanged.

## 10. Error Handling

- Storage unavailable: explain that local data could not be opened and offer retry.
- Encryption unavailable: block secret writes and explain the operating-system limitation.
- Decryption failed: keep the secret masked and identify the affected credential without exposing data.
- Invalid import: explain which validation category failed and leave data unchanged.
- Clipboard failure: retain the masked state and provide a retry action.
- Migration failure: preserve legacy data and provide export/recovery guidance.

Errors use direct language and actionable next steps. Generic success messages are avoided when a more specific result is available.

## 11. Verification

Validation covers:

- Data schema and migration tests
- Encryption/decryption service tests where Electron facilities are available
- IPC payload validation and allowlist tests
- Credential create, edit, reveal, copy, disable, and delete flows
- Search and filter behavior
- Import validation and non-destructive failure behavior
- Application startup smoke test
- Keyboard navigation and focus-state checks
- Windows packaging check

## 12. Documentation Updates

Update the README to describe the actual storage security model, development commands, project structure, backup format, and supported operating systems. Remove claims that are not guaranteed by the implementation.

## 13. Acceptance Criteria

- The app opens without mojibake or broken Chinese text.
- Provider Gallery is the default overview.
- Users can complete all scoped credential operations without renderer access to Node.js.
- Persisted credentials contain no plaintext API key values after migration.
- Reveal automatically remasks and copy provides clear feedback.
- Import failures and migration failures do not destroy existing data.
- The interface remains usable at the configured minimum window size.
- The application starts successfully and passes the focused verification suite.
