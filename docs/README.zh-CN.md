<div align="center">

<img src="../assets/logo.svg" width="96" height="96" alt="Better Antigravity Logo" />

# Better Antigravity

**让 Google Antigravity 界面层级更分明、操作像真 IDE 一样顺手**

[English](../README.md) | **简体中文 (当前)**

四层暗色视觉层级 & Harness 石墨主题 · IDE 级一键操作 Git 分支 · 一键呼出终端 · 直达内置 Mini IDE · 右侧实时预览设置抽屉

[**更新日志 (CHANGELOG)**](../CHANGELOG.md) · [**下载安装包 (Releases)**](https://github.com/285878535/better-antigravity/releases) · [**问题反馈 (Issues)**](https://github.com/285878535/better-antigravity/issues) · [**上游项目 (Obsidian Prism)**](https://github.com/RMvdesi/obsidian-prism)

<p>
  <a href="https://github.com/285878535/better-antigravity/releases"><img src="https://img.shields.io/github/v/release/285878535/better-antigravity?style=flat-square&color=3186ff&label=Release" alt="Latest Release" /></a>
  <img src="https://img.shields.io/badge/Version-1.0.9--beta.1-0f172a?style=flat-square" alt="Version 1.0.9-beta.1" />
  <img src="https://img.shields.io/badge/Platform-Windows%20%7C%20macOS%20Universal%20%7C%20Linux-1e293b?style=flat-square" alt="Platform" />
  <a href="../LICENSE"><img src="https://img.shields.io/badge/License-GPL--3.0-2563eb?style=flat-square" alt="License: GPL-3.0" /></a>
  <a href="../NOTICE"><img src="https://img.shields.io/badge/Attribution-Preserved%20(NOTICE)-8b5cf6?style=flat-square" alt="Attribution Preserved" /></a>
</p>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../assets/screenshots/hero-dark.webp" />
  <source media="(prefers-color-scheme: light)" srcset="../assets/screenshots/hero-light.webp" />
  <img src="../assets/screenshots/hero-dark.webp" width="100%" alt="Better Antigravity 界面演示" />
</picture>

</div>

> **上游致谢 (`GPL-3.0-only`) 与免责声明**
>
> 本项目基于 [@RMvdesi](https://github.com/RMvdesi) 的 [Obsidian Prism](https://github.com/RMvdesi/obsidian-prism) 二次开发，遵循 [`GPL-3.0-only`](../LICENSE) 协议开源，完整保留上游署名与变更声明（见 [`NOTICE`](../NOTICE) 与 [`THIRD_PARTY_NOTICES.md`](../THIRD_PARTY_NOTICES.md)）。纯运行期无损插件，不修改 `Antigravity.app`（`app.asar`）与宿主数据库；为独立社区开源项目，与 Google LLC 无隶属或背书关系。

---

## Better Antigravity 核心亮点

所有新增功能均 100% 做在插件内，并配有可视化独立开关：

### 1. 重调页面样式，视觉层级清晰分明
- **四层明度阶梯（`surfaceHierarchy`）+ 1px 清晰分割线（`borderContrast`）**：告别灰头土脸的扁平暗色，拉开侧边栏、主画布、悬浮输入框/消息卡片与内凹代码块的层次，模块边界利落清晰。
- **Harness 石墨主题（`palette: "harness"`）**：1:1 还原 DeepSeek Harness 冷石板暗色系（`#222427` 侧边栏、`#151517` 主画布、`#464A4D` 新建会话主按钮、`#2C2C2E` 悬浮输入框）与 macOS 原生系统字体，同时 100% 兼容分割线、圆角、强调色、侧栏紧凑等所有自定义选项。
- **清爽行内代码（`inlineCodeStyle`）与本地 `custom.css`**：中性灰 / 冰蓝 / 柔和青行内代码配色，支持在 `~/.gemini/config/plugins/obsidian-prism/custom.css` 写入自定义样式并自动热生效。

<p align="center">
  <img src="../assets/screenshots/ba-harness-theme-settings-modal.png" width="100%" alt="Harness 石墨主题与居中设置弹窗" />
</p>

### 2. IDE 级顶部三连快捷入口：一键分支 · 直达文件 · 一键终端
- **顶部标题栏快捷栏**：集成 `main ▾`（Git 分支切换）、`Files`（Mini VS Code 工作台）与 `>_`（一键终端）三个高频入口。

<p align="center">
  <img src="../assets/screenshots/ba-topbar-workbench-actions.png" width="280" alt="顶部标题栏快捷入口：Git 分支切换、Files 与一键终端" />
</p>

- **一键操作 Git 分支（`gitBranchBar`）**：点击分支胶囊弹出 VS Code 同款 QuickPick 面板，支持模糊搜索切换分支、新建分支、基于指定分支新建或分离头（detached HEAD）检出。

<p align="center">
  <img src="../assets/screenshots/ba-git-branch-quickpick.png" width="600" alt="顶部栏 Git 分支切换器 QuickPick" />
</p>

- **一键终端（`quickTerminalModule`）**：点击 **`>_`** 或按 **`Ctrl+\``** / **`Cmd+J`** 一步展开、切回或收起内置终端；右键 **`>_`** 直接用系统外部终端（优先 `iTerm2`，否则 `Terminal.app`）在当前项目根目录打开。

### 3. 直达 Mini IDE（`miniIdeModule` · `Files` / `Cmd+Shift+E`）
- **真分屏零遮挡**：点击顶部栏 **`Files`** 或按 **`Cmd+Shift+E`** 一键展开，自动将中间对话区与输入框平滑推挤收窄，支持拖拽调宽与全宽切换。
- **完整项目目录树**：左侧懒加载整个项目文件夹，支持实时搜文件名、彩色语言标（`V` / `TS` / `JS` / `#` / `{}` / `M` 等）与 `git status` 状态着色（`M` / `U` / `A` / `D`）。
- **语法高亮预览 & 直接编辑保存**：右侧多 Tab 代码区采用 VS Code Dark+ 配色，全面支持 **`.vue`**（`<template>` / `<script>` / `<style>` 分别高亮）、`.ts/.js/.css/.json/.md` 等，彻底解决 `.vue` 预览全白问题；支持一键切换编辑态并 **`Cmd+S` / `Ctrl+S`** 保存。
- **与对话深度联动**：
  - 对话中右键任意文件或侧栏项目 `⋮` 菜单 → **「在内置 IDE 中显示」**，直达 Mini IDE 并自动展开父目录高亮定位；
  - Mini IDE 中选中代码右键 → 带 **`@相对路径#L起-L止`** 与代码块一键插入对话输入框；
  - 鼠标移入对话里的文件胶囊（`filePathTooltip`）→ 立即弹出 Codex 风格气泡显示完整路径与行号。

<p align="center">
  <img src="../assets/screenshots/ba-mini-ide-workbench.png" width="100%" alt="Mini VS Code 工作台：目录树、语法高亮与右键插入对话" />
</p>

<p align="center">
  <img src="../assets/screenshots/ba-file-hover-and-context-menu.png" width="440" alt="文件悬浮完整路径气泡与增强右键菜单" />
</p>

### 4. 实时预览设置抽屉 & 上游 Bug 修复
- **右侧无遮罩设置抽屉**：左上角「自定义扩展」下方提供独立 **Better Antigravity** 入口，点开贴右侧滑出，边调样式边看主界面实时效果（支持搜索、按住透视主界面、一键切换居中双栏）。
- **已修复上游问题**：引用芯片后平滑光标错位（`#210`）、Chat 模式勾选 MCP 报错（`#214`）、SSH 双窗口 5h 额度串账号（`#199`）、Chat 模式支持选用 Claude 模型（`#212`）、本地 `custom.css` 加载（`#85`）。

<p align="center">
  <img src="../assets/screenshots/ba-settings-appearance-docked.png" width="48%" alt="右侧停靠设置抽屉：外观与版面" />
  <img src="../assets/screenshots/ba-settings-utility-modules.png" width="48%" alt="右侧停靠设置抽屉：实用模块开关" />
</p>

---

## 界面预览

### 1. 配色方案

<p align="center">
  <img src="../assets/screenshots/palettes.webp" width="100%" alt="深浅配色方案" />
</p>

| 主题预设 | 配置键值 | 侧栏底色 | 主画布 | 说明 |
| :--- | :--- | :--- | :--- | :--- |
| **Harness 石墨** | `palette: "harness"` | `#222427` | `#151517` | 1:1 DeepSeek Harness 冷石板暗色系，配清秀原生系统字体 |
| **深空黑曜** | `palette: "obsidian"` | `#111114` | `#1A1A1E` | Codex 四层暗色明度阶梯，高对比度代码阅读配色 |
| **暖炭玄岩** | `palette: "warm"` | `#121110` | `#1C1B19` | 暖炭褐底色，低蓝光夜间配色 |
| **白昼冷晶** | `lightPreset: "crystal"` | `#E8EEF6` | `#F4F7FB` | 冷调浅灰蓝侧栏与高明度工作区 |
| **暖白画册** | `lightPreset: "alabaster"` | `#EBE6DC` | `#F6F4EE` | 暖白纸色背景，柔和对比度浅色配色 |

### 2. 光学细节：上下文试管 · 推理滑块 · 切工水晶

<p align="center">
  <img src="../assets/screenshots/optics.webp" width="100%" alt="512K 上下文试管、推理等级滑块与 Orchestrator 切工水晶" />
</p>

### 3. 像素伙伴

<p align="center">
  <img src="../assets/screenshots/companions.webp" width="100%" alt="像素伙伴叠叠乐与彩虹彩蛋" />
</p>

### 4. Chat 对话模式（Beta）

<p align="center">
  <img src="../assets/screenshots/chat-mode.webp" width="100%" alt="Chat 对话模式（Beta）" />
</p>

---

## 快速安装

```bash
git clone https://github.com/285878535/better-antigravity.git
cd better-antigravity
npm run install:plugin
```

- **本地修改后热同步**：`npm run install:plugin`
- **一键卸载还原官方原貌**：`npm run remove`

## 开源协议

本项目遵循 **GNU General Public License v3.0 only**（[`LICENSE`](../LICENSE)），上游署名与变更记录见 [`NOTICE`](../NOTICE) 与 [`THIRD_PARTY_NOTICES.md`](../THIRD_PARTY_NOTICES.md)。
