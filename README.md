<div align="center">

<img src="assets/logo.svg" width="96" height="96" alt="Better Antigravity Logo" />

# Better Antigravity

**Make Google Antigravity look layered and work like a real IDE**

**English (Current)** | [简体中文](./docs/README.zh-CN.md)

Clear 4-tier visual hierarchy & Harness Slate theme · One-click Git branch switcher · One-click terminal · Built-in Mini IDE · Live-preview settings drawer

[**Changelog**](./CHANGELOG.md) · [**Releases**](https://github.com/285878535/better-antigravity/releases) · [**Issues**](https://github.com/285878535/better-antigravity/issues) · [**Upstream (Obsidian Prism)**](https://github.com/RMvdesi/obsidian-prism)

<p>
  <a href="https://github.com/285878535/better-antigravity/releases"><img src="https://img.shields.io/github/v/release/285878535/better-antigravity?style=flat-square&color=3186ff&label=Release" alt="Latest Release" /></a>
  <img src="https://img.shields.io/badge/Version-1.0.10-0f172a?style=flat-square" alt="Version 1.0.10" />
  <img src="https://img.shields.io/badge/Platform-Windows%20%7C%20macOS%20Universal%20%7C%20Linux-1e293b?style=flat-square" alt="Platform" />
  <a href="./LICENSE"><img src="https://img.shields.io/badge/License-GPL--3.0-2563eb?style=flat-square" alt="License: GPL-3.0" /></a>
  <a href="./NOTICE"><img src="https://img.shields.io/badge/Attribution-Preserved%20(NOTICE)-8b5cf6?style=flat-square" alt="Attribution Preserved" /></a>
</p>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/screenshots/hero-dark.webp" />
  <source media="(prefers-color-scheme: light)" srcset="assets/screenshots/hero-light.webp" />
  <img src="assets/screenshots/hero-dark.webp" width="100%" alt="Better Antigravity showcase" />
</picture>

</div>

> **Upstream Attribution (`GPL-3.0-only`) & Disclaimer**
>
> Built upon [Obsidian Prism](https://github.com/RMvdesi/obsidian-prism) by [@RMvdesi](https://github.com/RMvdesi), licensed under [`GPL-3.0-only`](./LICENSE). Upstream notices are preserved in [`NOTICE`](./NOTICE) and [`THIRD_PARTY_NOTICES.md`](./THIRD_PARTY_NOTICES.md). Zero modification to `Antigravity.app` (`app.asar`) or host databases. Independent open-source project; not affiliated with or endorsed by Google LLC.

---

## Why Better Antigravity? (At a Glance)

### ✨ New Features

1. **Built-in Mini IDE (`Cmd+Shift+E`)**: Split-pane file tree with `git status`, multi-tab syntax highlighting (`.vue` SFC supported), `Cmd+S` editing, one-click **Copy Code** button, and VS Code-style file ops (New, Cut/Copy/Paste, Rename, Delete, Reveal, Add to Chat).
2. **Top-Bar Git Branch Switcher**: Displays the current branch with a Git icon; click to search, switch, create branches, or checkout detached HEAD.
3. **One-Click Terminal (``Ctrl+` `` / `Cmd+J`)**: Toggle the built-in terminal in one click, or right-click **`>_`** to open the workspace in iTerm2 / Terminal.app.
4. **Drag-and-Drop Folder to Create Project**: Drop a folder onto the sidebar to auto-create the project and start a new chat (with duplicate check), or drop into the *Create Project* modal.
5. **Resizable & Collapsible Left Sidebar**: Drag the sidebar border to resize or collapse/expand natively, with automatic width persistence.
6. **Harness Slate Theme & User Message Bubbles**: DeepSeek Harness dark theme with 4-tier contrast, customizable user bubble backgrounds, and local `custom.css` hot-reload.
7. **Live-Preview Settings Drawer**: Non-blocking right-side drawer with instant preview, hold-to-peek, cross-tab search, and centered modal toggle.
8. **Dedicated Typography & Fine-Grained Color Tab**: Standalone **Typography** tab consolidating chat body font/size/line-height, code font/size/wrap, sidebar font/size (including project headers), light-mode inline code presets, and 6 native color pickers + HEX/RGB/RGBA inputs (chat text, sidebar text, inline code text/bg, code block text/bg).
9. **Refreshed Brand Identity**: New vector **Better Antigravity** logo (dark squircle + 4-color Antigravity wing + golden sparkle), true-color sidebar Antigravity wing icon with compact `HARNESS` badge, and unified `Better Antigravity` settings titles.

### ⚡ Antigravity UX Optimizations

1. **Larger Image Previews & Multi-Image Paste**: Enlarged `76×76px` composer thumbnails with easy delete, plus duplicate-free multi-image clipboard paste.
2. **Codex-Style Account Footer (Customizable)**: Shows your real Google avatar, name, and plan badge (`Ultra`) in the bottom-left with customizable display name & plan label in settings (keeps native *Settings* when signed out).
3. **5h & Weekly Quota Ticker**: Cycles `5h` and `Weekly` quota every 2.8s in the compact status bar, pausing on hover or open card.
4. **Quick Open in Built-in IDE (Right-Click / Click / Double-Click Toggles)**: Open chat file chips, *Files Edited* rows, or project `⋮` items in Mini IDE via right-click, double-click, or single-click (conflict-free toggles in settings), with instant full-path hover tooltips.
5. **Clean Code Selection & Copy**: `Cmd+A` in Mini IDE and host right-side file previews selects only the code (never the sidebar tree or chat), and copying automatically strips line numbers.
6. **Cleaner Top Bar & Model Picker**: Unified borderless ghost top-bar icons with portal tooltips, removed the `10Ne` model badge, and fixed the top-right toggle background mismatch.
7. **Instant Language Sync & Upstream Fixes**: Live-syncs UI & menus with host language, fixes *New Project* menu translation delay, and includes upstream fixes (`#210`, `#214`, `#199`, `#212`).

---

## Feature Details & Screenshots

Every new feature is 100% plugin-side with its own on/off toggle in the settings drawer:

### 1. Clear Visual Hierarchy & Harness Slate Theme
- **Distinct 4-Tier Layering (`surfaceHierarchy`) & Crisp `1px` Dividers (`borderContrast`)**: Eliminates flat, muddy dark grays with clear separation across sidebar, main canvas, elevated composer/cards, and recessed code blocks.
- **Harness Slate Theme (`palette: "harness"`)**: 1:1 DeepSeek Harness cool-slate dark theme (`#222427` sidebar, `#151517` canvas, `#464A4D` primary button, `#2C2C2E` composer) paired with native system typography, while staying 100% reactive to all border, corner, accent, and compact toggles.
- **Clean Inline Code (`inlineCodeStyle`) & Local `custom.css`**: Neutral gray / Ice Blue / Soft Mint inline code chips, plus local `~/.gemini/config/plugins/obsidian-prism/custom.css` override support.

<p align="center">
  <img src="assets/screenshots/ba-harness-theme-settings-modal.png" width="100%" alt="Harness Slate theme and centered Better Antigravity settings modal" />
</p>

### 2. IDE-Style One-Click Top Bar: Git Branch · Mini IDE · Terminal
- **Top-Bar Quick Actions**: Unified `main ▾` (Git Branch Switcher), `Files` (Mini VS Code Explorer), and `>_` (Quick Terminal) pills right in the title bar.

<p align="center">
  <img src="assets/screenshots/ba-topbar-workbench-actions.png" width="280" alt="Top-bar quick actions: Git branch switcher, Files, and Quick Terminal" />
</p>

- **One-Click Git Branch Switcher (`gitBranchBar`)**: Click the active branch pill to open a VS Code-style QuickPick modal to search & switch branches, create a new branch, create from a base ref, or checkout detached HEAD.

<p align="center">
  <img src="assets/screenshots/ba-git-branch-quickpick.png" width="600" alt="Top-bar Git branch switcher QuickPick" />
</p>

- **One-Click Terminal (`quickTerminalModule`)**: Click **`>_`** or press **``Ctrl+` ``** / **`Cmd+J`** to open, focus, or collapse the built-in terminal in one step; right-click **`>_`** to open the current workspace in your external macOS terminal (iTerm2 / Terminal.app).

### 3. Instant Mini IDE (`miniIdeModule` · `Files` / `Cmd+Shift+E`)
- **True Split-Pane Workspace**: Smoothly pushes the conversation pane with zero overlap; drag to resize or toggle full width.
- **Full Project Explorer**: Complete workspace tree on the left with real-time file filtering, color-coded language badges, and live `git status` markers (`M` / `U` / `A` / `D`).
- **VS Code Dark+ Highlighting & Editing**: Multi-tab viewer supporting `.vue` (SFC `<template>` / `<script>` / `<style>`), `.ts/.tsx/.js/.jsx`, `.css`, `.json`, `.md`, etc., with in-place editing and **`Cmd+S` / `Ctrl+S`** save.
- **Deep Chat Integration**:
  - Right-click any file pill in chat or project `⋮` menu → **Show in Built-in IDE** to jump directly to that file/project with parent folders expanded;
  - Right-click selected code in Mini IDE → insert `@relative/path#Lstart-Lend` + code snippet straight into the chat composer;
  - Hover any file pill in chat (`filePathTooltip`) for an instant Codex-style full path & line-range tooltip.

<p align="center">
  <img src="assets/screenshots/ba-mini-ide-workbench.png" width="100%" alt="Mini VS Code workbench with file tree, syntax highlighting, and code selection menu" />
</p>

<p align="center">
  <img src="assets/screenshots/ba-file-hover-and-context-menu.png" width="440" alt="Instant file path hover tooltip and enhanced right-click menu" />
</p>

### 4. Live-Preview Settings Drawer & Upstream Fixes
- **Non-Blocking Right Settings Drawer**: Dedicated **Better Antigravity** entry beneath *Customizations*; tweak themes and utility toggles while watching the workspace update live, with search, hold-to-peek, and centered modal toggle.
- **Upstream Fixes Included**: Smooth caret positioning after quote chips (`#210`), Chat mode MCP tool registration (`#214`), SSH multi-window 5h quota isolation (`#199`), Claude model support in Chat mode (`#212`), and local `custom.css` injection (`#85`).

<p align="center">
  <img src="assets/screenshots/ba-settings-appearance-docked.png" width="48%" alt="Docked Appearance settings drawer" />
  <img src="assets/screenshots/ba-settings-utility-modules.png" width="48%" alt="Docked Utility Modules settings drawer" />
</p>

---

## Visual Overview

### 1. Theme Presets

<p align="center">
  <img src="assets/screenshots/palettes.webp" width="100%" alt="Theme presets" />
</p>

| Theme Preset | Config Key | Sidebar | Canvas | Notes |
| :--- | :--- | :--- | :--- | :--- |
| **Harness Slate** | `palette: "harness"` | `#222427` | `#151517` | 1:1 DeepSeek Harness cool-slate dark theme with crisp native typography |
| **Obsidian Dark** | `palette: "obsidian"` | `#111114` | `#1A1A1E` | Codex-style 4-tier dark hierarchy tuned for high-contrast code reading |
| **Warm Charcoal** | `palette: "warm"` | `#121110` | `#1C1B19` | Warm charcoal dark palette with reduced blue-light glare |
| **Daylight Crystal** | `lightPreset: "crystal"` | `#E8EEF6` | `#F4F7FB` | Cool slate-blue sidebar paired with a bright workspace canvas |
| **Warm Alabaster** | `lightPreset: "alabaster"` | `#EBE6DC` | `#F6F4EE` | Warm paper-tinted daylight palette with softer contrast |

### 2. Optical Details: Context Vial · Effort Slider · Cut Crystal

<p align="center">
  <img src="assets/screenshots/optics.webp" width="100%" alt="512K context vial, reasoning effort slider and Orchestrator cut crystal" />
</p>

### 3. Pixel Companions

<p align="center">
  <img src="assets/screenshots/companions.webp" width="100%" alt="Pixel companions tower and rainbow easter egg" />
</p>

### 4. Chat Mode (Beta)

<p align="center">
  <img src="assets/screenshots/chat-mode.webp" width="100%" alt="Chat Mode (Beta)" />
</p>

---

## Quick Start & Usage

### 1. Install

- **Option A — Prebuilt Installer (Recommended)**: Download from [**Releases**](https://github.com/285878535/better-antigravity/releases/latest):
  - **Windows (`x64`)**: Run `obsidian-prism-installer.exe` (auto-patches your Antigravity shortcut with `--remote-debugging-port=0` and installs the background watcher).
  - **macOS (`Universal`)**: Open `Obsidian-Prism-macOS-universal.dmg` (Apple Silicon + Intel) and launch via **`~/Applications/Better Antigravity.app`**.
  - **Linux**: Extract `obsidian-prism-linux-portable.tar.gz` and run the included installer script.
- **Option B — Install from Source (macOS / Windows / Linux, Node.js >= 22)**:
```bash
git clone https://github.com/285878535/better-antigravity.git
cd better-antigravity
npm run install:plugin
```

- **macOS Launch**: After installation, launch Antigravity via **`~/Applications/Better Antigravity.app`** (pin it to your Dock for 1-click lossless launch).
- **Update**: Run `git pull && npm run install:plugin` to hot-sync without restarting Antigravity.
- **Uninstall**: Run `npm run remove` to cleanly restore vanilla Antigravity.

### 2. Everyday Usage
- **Open Settings**: Click **Better Antigravity** in the top-left sidebar (right beneath *Customizations*) to open the live-preview settings drawer for themes, language, user bubbles, and module toggles.
- **Top-Bar Shortcuts**: Click the **Git Branch** pill to switch branches; click the **Folder icon** (`Cmd+Shift+E`) to toggle the built-in Mini IDE; click **`>_`** (``Ctrl+` `` / `Cmd+J`) for the terminal (right-click **`>_`** to open in iTerm2 / Terminal.app).
- **Right-Click Everywhere**: Right-click any chat file chip, *Files Edited* row, or sidebar project `⋮` menu → **Show in Built-in IDE**; right-click inside the Mini IDE file tree for New, Cut/Copy/Paste, Rename, Delete, Reveal, and Add to Chat.
- **Drag & Resize**: Drag a folder from Finder onto the left sidebar to auto-create a project and start a new chat; drag the left sidebar border to resize or collapse/expand.

## License

Licensed under **GNU General Public License v3.0 only** ([`LICENSE`](./LICENSE)). Upstream credits and modification notices are preserved in [`NOTICE`](./NOTICE) and [`THIRD_PARTY_NOTICES.md`](./THIRD_PARTY_NOTICES.md).
