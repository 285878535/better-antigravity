# Better Antigravity

**English** | [简体中文](./docs/README.zh-CN.md)

A lightweight, non-destructive IDE-workflow and visual-hierarchy plugin for Google Antigravity — built as a community derivative of [RMvdesi/obsidian-prism](https://github.com/RMvdesi/obsidian-prism) (`GPL-3.0-only`).

- Zero modification to `Antigravity.app` (`app.asar`) or host SQLite databases
- Runtime CDP injection with instant hot-sync and clean uninstall
- Every feature ships with an independent on/off toggle in the settings drawer

> **Upstream Attribution & Disclaimer**
>
> Built upon [Obsidian Prism](https://github.com/RMvdesi/obsidian-prism) by [@RMvdesi](https://github.com/RMvdesi) under [GPL-3.0-only](./LICENSE). Upstream copyright and modification notices are preserved in [`NOTICE`](./NOTICE) and [`THIRD_PARTY_NOTICES.md`](./THIRD_PARTY_NOTICES.md). Better Antigravity is an independent open-source project and is not affiliated with or endorsed by Google LLC.

---

## Key Features

### 1. Visual Themes & Clarity
- **Harness Slate Theme (`palette: "harness"`)**: 1:1 DeepSeek Harness dark slate palette (`#222427` sidebar, `#151517` main canvas, `#464A4D` primary action button, `#2C2C2E` composer) paired with native system typography, while remaining 100% reactive to border contrast, corner style, accent tone, and compact sidebar toggles.
- **Codex-Style 4-Tier Dark Hierarchy (`surfaceHierarchy`)**: Clear luminance separation across sidebar, canvas, elevated cards/composer, and recessed code blocks.
- **Crisp 1px Dividers (`borderContrast`)**: Clean structural borders between sidebar, title bar, cards, and code blocks.
- **Clean Inline Code Palettes (`inlineCodeStyle`)**: Neutral GitHub/Codex gray, Ice Blue, or Soft Mint chips instead of harsh yellow highlights.
- **Local `custom.css` Override**: Place custom CSS in `~/.gemini/config/plugins/obsidian-prism/custom.css` (preserved across upgrades and hot-reloaded automatically).

### 2. Mini VS Code Workspace Explorer (`miniIdeModule`)
- **True Split-Pane Layout**: Open via the top-bar **`Files`** button or **`Cmd+Shift+E`**. Pushes the conversation pane smoothly with zero overlap and supports drag-to-resize or full-width toggle.
- **Project File Tree**: Lazy-loaded full workspace tree on the left with color-coded language badges, real-time file filtering, and live `git status` markers (`M` / `U` / `A` / `D` + dirty folder indicators).
- **VS Code Dark+ Syntax Highlighting**: Multi-tab code viewer supporting `.vue` (SFC `<template>` / `<script>` / `<style>`), `.ts/.tsx/.js/.jsx`, `.css/.scss`, `.html`, `.json`, `.md`, `.py`, `.go`, `.rs`, and more (light mode adapted).
- **In-Place Editing & Saving**: Switch any file into Edit mode with synced line numbers, `Tab` indentation, dirty indicator dot, and **`Cmd+S` / `Ctrl+S`** save with automatic Git status refresh.
- **Send Code Selection to Chat (`@file#Lstart-Lend`)**: Right-click inside the code area to insert selected lines (or `@relative/path`) directly into the Antigravity composer.

### 3. Top-Bar Git Branch Switcher (`gitBranchBar`)
- Displays the active Git branch pill right in the title bar.
- Click to open a VS Code-style QuickPick modal to switch branches, create a new branch, create from a base branch, or checkout a detached ref.

### 4. One-Click Terminal (`quickTerminalModule`)
- Top-bar **`>_`** button plus **`Ctrl+\``** / **`Cmd+J`** shortcuts to toggle or open the built-in Antigravity terminal in a single step.
- Right-click **`>_`** to open the current project root directly in your external macOS terminal (iTerm2 if installed, otherwise Terminal.app).

### 5. Conversation & Settings Ergonomics
- **Live-Preview Settings Drawer**: Dedicated **Better Antigravity** entry directly beneath *Customizations* in the top-left sidebar. Opens as a non-blocking right drawer so visual changes apply live on the workspace, with hold-to-peek transparency, search filtering, and one-click toggle to a centered two-column modal.
- **Unified File Context Menu**: Left-click keeps official preview/review intact; right-click any file pill to **Reveal in Project** (auto-expands parent folders and highlights the file in Mini VS Code).
- **Instant File Path Tooltip (`filePathTooltip`)**: Hover any file pill in a conversation to see a Codex-style rounded tooltip with the decoded full file path and line range.

### 6. Upstream Fixes Included
- Fixed smooth caret mispositioning before quote chips (`#210`).
- Fixed Sidebar Studio Chat mode MCP tool registration errors on Antigravity 2.x (`#214`).
- Fixed SSH remote + local multi-window 5h quota cache cross-contamination (`#199`).
- Enabled Claude models and fixed dynamic model description mapping in Chat mode (`#212`).
- Added local `custom.css` compilation and cache-invalidation support (`#85`).

---

## Quick Start

```bash
git clone https://github.com/285878535/better-antigravity.git
cd better-antigravity
npm run install:plugin
```

- **Sync after local edits**: `npm run install:plugin`
- **Remove / restore vanilla Antigravity**: `npm run remove`

## License

Licensed under **GNU General Public License v3.0 only** ([`LICENSE`](./LICENSE)). See [`NOTICE`](./NOTICE) and [`THIRD_PARTY_NOTICES.md`](./THIRD_PARTY_NOTICES.md) for upstream attribution.
