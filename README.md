# OmniDesk

OmniDesk is an early Windows desktop app foundation for private, offline-first file utilities. This repository contains a runnable MVP, not the complete commercial feature set described in the original product vision. Only the workflows listed as available below are implemented; other tools are labeled as planned in the app.

## What works in this build

- **PDF:** merge selected PDFs into one file; split a PDF into one file per page.
- **Files:** scan a user-selected folder recursively for byte-identical files. Results are reported using paths relative to that folder. Nothing is deleted.
- **Local preferences and history:** language and appearance settings plus recent task records are stored in a SQLite database in Electron's user-data directory.
- **English and Dutch interface**, dark/light/system appearance, and an offline-first app shell.
- **PDF drag-and-drop** through the native file-backed preload bridge; dropped documents are checked before being registered for processing.
- **Windows packaging configuration:** x64 NSIS installer with a per-user install option.
- **Optional release updates:** manually checked by default. Users may opt in to checks and automatic downloads at startup; installing a downloaded update still requires a restart. No network request is required by offline tools.

The PDF workflow currently accepts up to 100 MB combined input and splits documents of up to 500 pages. Split pages are placed in a new uniquely named subfolder so existing files are not overwritten. Duplicate scans are limited to 20,000 files. These bounds reduce accidental memory and disk pressure; they are not claims of support for unlimited batch jobs.

## Requirements and development

- Node.js 20.19+ or 22.12+ and npm.
- Windows is required to build the Windows NSIS installer. On other platforms, `npm run build` still builds the app bundles.

```powershell
npm install
npm run dev
```

Quality checks:

```powershell
npm run typecheck
npm test
npm run build
```

Build the Windows installer:

```powershell
npm run dist:win
```

The installer is written to `release/`. Publish configuration targets GitHub Releases for `tureluur-ux/tfwb-desk`; publishing requires an authorized GitHub release workflow and is not performed by the local build.

## Security and privacy notes

- Renderer Node integration is disabled. A sandboxed preload exposes a small, typed set of IPC operations; the main process validates the sender and resolves renderer-visible file tokens to paths chosen through native dialogs.
- File work is performed locally. The duplicate finder hashes file contents using SHA-256 after grouping by size and skips symbolic links.
- SQLite persistence uses the pure WebAssembly `sql.js` runtime. The database is local application data, not encrypted storage. Do not store passwords or sensitive secrets in it.
- Updates are a separate online feature. PDF and duplicate-finder operations do not require a network connection.
- The signed-license verifier uses Ed25519 and has no embedded or generated issuer key in this repository. Its document contains base64url-encoded UTF-8 JSON payload bytes (`product`, `licenseId`, `issuedAt`, optional `expiresAt`/`email`) and a base64url Ed25519 signature over those exact bytes. A product release must only be configured with the real issuer's public key after the issuer supplies it. Without that key, the app correctly reports license verification as unconfigured. A public key is not a secret, but a fabricated key would make the license trust model meaningless.
- No AI, OCR, archive, image, audio, video, startup-management, hardware-monitoring, password-manager, encryption, or secure-vault feature is represented as working in this MVP. They remain roadmap items.

## Project layout

- `src/main/` — Electron main process, SQLite persistence, file workflows, license verifier.
- `src/preload/` — renderer-safe IPC bridge.
- `src/renderer/` — React/TypeScript interface, translations, Tailwind styles.
- `src/shared/` — typed API shared by the preload and UI.
- `tests/` — persistence, file-workflow, and signed-license tests.

## Updating

The Settings page exposes an explicit update check and an opt-in automatic check/download preference (off by default). Installed builds use `electron-updater` and the GitHub Releases metadata configured in `package.json`. Update delivery requires published, correctly versioned release artifacts; it is not required for offline functionality. Production distribution should additionally use a code-signing certificate and a release process that verifies artifacts before publication.
