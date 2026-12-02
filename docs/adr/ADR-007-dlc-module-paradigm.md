# ADR-007: DLC Module Paradigm
- **Status**: Accepted (Immutable)
- **Protected rule**: [`install-manifest.cjs`](../../src/platform/install-manifest.cjs) keeps `dlc/` protected

## Context
DLC packs contain independently installed assets and executable engine files. They need isolated storage, integrity checks, lifecycle control, and an uninstall receipt that reflects the actual filesystem state.

## Decision
1. Store packs under `~/.gemini/antigravity/sidecar_data/obsidian-prism/dlc/<id>/`, separate from the plugin directory. Migrate legacy `<pluginDir>/dlc/<id>/` packs without deleting their source, and protect `dlc/` in each installer manifest.
2. Prefer `dlc.manifest.json` and accept legacy `manifest.json`. Validate `compat.minPrismVersion`, `compat.maxPrismVersion`, `compat.platforms`, and `compat.arch`, then verify every declared `integrity.files` SHA-256. Missing or mismatched files produce a structured `corrupted` state.
3. Manage packs through `discover` -> `install` -> `verify` -> `activate` -> `deactivate` -> `uninstall`.
4. Uninstall in order: `await stopRuntime()`, `await cleanupSceneWindows()`, retry directory removal and confirm disappearance with `fs.existsSync`, fall back wallpaper slots in memory and on disk to `obsidian-caustics`, preserve `obsidian-prism-we-props.json` unless `purgePrefs: true`, then return a complete receipt. Locked files return `dlc_files_locked` and a nine-locale `humanError` with `what`, `why`, `action`, and `message`.
5. Keep `config.json` free of DLC installation lists, local paths, and hash metadata.

## Why Never Revert
Mixing packs with plugin installation files risks data loss during upgrades. Without content verification, lifecycle controls, and a filesystem-confirmed uninstall, the reported pack state can diverge from disk and runtime state.

## Consequences
All package status and removal receipts derive from verified files and the final on-disk state.
