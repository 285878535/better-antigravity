<div align="center">

<img src="../assets/logo.svg" width="96" height="96" alt="Better Antigravity Logo" />

# Better Antigravity

**让 Google Antigravity 视觉更有层次、交互更像真正的 IDE**

[English](../README.md) | **简体中文（当前）**

</div>

> **上游致谢 (`GPL-3.0-only`) 与免责声明**
>
> 本项目基于 [@RMvdesi](https://github.com/RMvdesi) 的 [Obsidian Prism](https://github.com/RMvdesi/obsidian-prism) 二次开发，遵循 [`GPL-3.0-only`](../LICENSE) 协议开源，完整保留上游署名与变更声明（见 [`NOTICE`](../NOTICE) 与 [`THIRD_PARTY_NOTICES.md`](../THIRD_PARTY_NOTICES.md)）。纯运行期无损插件，不修改 `Antigravity.app`（`app.asar`）与宿主数据库；为独立社区开源项目，与 Google LLC 无隶属或背书关系。

---

## 为什么选择 Better Antigravity？

### ✨ 新增功能

1. **内置 Mini IDE 工作台（`Cmd+Shift+E`）**：分屏浏览目录树与 `git status`，支持多 Tab 高亮编辑（含 `.vue` 与 `Cmd+S` 保存）、右上角一键「复制代码」及 VS Code 同款文件右键操作（新建、剪切/复制/粘贴、重命名、删除、访达定位、引入对话）。
2. **顶部一键 Git 分支切换**：标题栏带分支图标显示当前分支，点击即可搜索切换、新建分支或检出 detached HEAD。
3. **一键终端（``Ctrl+` `` / `Cmd+J`）**：单击收放内置终端，右键 **`>_`** 直接用 iTerm2 / Terminal.app 打开当前项目目录。
4. **拖放文件夹秒建项目**：从访达拖文件夹到左侧边栏直接建项目并开新对话（自动去重），系统「创建项目」弹窗同样支持拖入。
5. **侧边栏自由拖拽调宽与收起**：拖动最左侧栏边框即可调宽或原生收起/展开，自动记忆宽度。
6. **Harness 石墨主题 & 用户气泡背景**：1:1 DeepSeek Harness 暗色四层层级、自定义用户消息气泡底色与本地 `custom.css` 热覆盖。
7. **右侧实时预览设置抽屉**：无黑幕遮罩、边调边看效果，支持跨分页搜索、按住透视与居中双栏切换。
8. **独立「字体排版」分页与精细配色**：集中管理对话正文字体/字号/行高、代码块字号与自动换行、侧边栏字体/字号（含项目名称），补齐浅色模式行内代码配色，并新增 **6 项原生拾色器 + HEX/RGB/RGBA 输入**（对话正文色、侧边栏文字色、行内代码文字/背景色、代码块文字/背景色）。
9. **全新 Better Antigravity 品牌视觉**：重绘深色圆角 + 原版四色飞翼 + 金色星芒矢量 Logo，侧边栏左上角换装原版四色 Antigravity 飞翼图标与精致小号 `HARNESS` 徽标，统一原设置标题为 `Better Antigravity`。

### ⚡ 针对 Antigravity 的体验优化

1. **大图附件预览 & 多图一次粘贴**：`76×76px` Codex 风格缩略图与常显删除按钮，支持一次粘贴多张图且不再重复。
2. **左下角真实账号卡片（支持自定义）**：展示真实 Google 头像、用户名与套餐徽标（如 `Ultra`），支持在设置中自定义用户名和套餐名，未登录时保持原生「设置」。
3. **5h 与周额度上下轮播**：底部状态条每 2.8 秒平滑轮播 `5h` 与 `周` 剩余额度，悬停或展开详情时自动暂停。
4. **随处直达内置 IDE（右键 / 单击 / 双击开关）**：对话文件胶囊、「N 个文件已修改」卡片行、侧栏项目菜单均支持右键或左键双击/单击（可在实用模块独立开关，单双击防冲突）直达内置 IDE，悬浮即看完整路径。
5. **代码全选 & 复制净化**：内置 IDE 与宿主右侧文件预览按 `Cmd+A` 仅全选当前代码（不误选目录树与对话区），复制代码自动剔除行号。
6. **顶栏与模型栏视觉净化**：顶栏按钮统一为无边框纯图标 + 防遮挡悬浮提示，移除冗余 `10Ne` 模型标签，修复右上角图标色块。
7. **语言瞬时跟随 & 上游修复**：插件与菜单随宿主语言实时切换，修复「新建项目」菜单翻译延迟，并合入多项上游修复（`#210` / `#214` / `#199` / `#212`）。

---

## 功能详解与实机截图

所有新增功能均 100% 做在插件内，并配有可视化独立开关：

### 1. 重调页面样式，视觉层级清晰分明

- **四层明度阶梯（`surfaceHierarchy`）+ 1px 清晰分割线（`borderContrast`）**：告别灰头土脸的扁平暗色，拉开侧边栏、主画布、悬浮输入框/消息卡片与内凹代码块的层次，模块边界利落清晰。
- **Harness 石墨主题（`palette: "harness"`）**：1:1 还原 DeepSeek Harness 冷石板暗色系（`#222427` 侧边栏、`#151517` 主画布、`#464A4D` 新建会话主按钮、`#2C2C2E` 悬浮输入框）与 macOS 原生系统字体，同时 100% 兼容分割线、圆角、强调色、侧栏紧凑等所有自定义选项。
- **清爽行内代码（`inlineCodeStyle`）与本地 `custom.css`**：中性灰 / 冰蓝 / 柔和青行内代码配色，支持在 `~/.gemini/config/plugins/obsidian-prism/custom.css` 写入自定义样式并自动热生效。

<p align="center">
  <img src="../assets/screenshots/ba-harness-theme-showcase-v2.png" width="100%" alt="Harness 石墨主题与 Better Antigravity 主界面" />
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

- **一键终端（`quickTerminalModule`）**：点击 **`>_`** 或按 **``Ctrl+` ``** / **`Cmd+J`** 一步展开、切回或收起内置终端；右键 **`>_`** 直接用系统外部终端（优先 `iTerm2`，否则 `Terminal.app`）在当前项目根目录打开。

### 3. 新增 Mini IDE，一键直达（`miniIdeModule` · `Files` / `Cmd+Shift+E`）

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

| 主题预设               | 配置键值                     | 侧栏底色    | 主画布      | 说明                                                  |
| :--------------------- | :--------------------------- | :---------- | :---------- | :---------------------------------------------------- |
| **Harness 石墨** | `palette: "harness"`       | `#222427` | `#151517` | 1:1 DeepSeek Harness 冷石板暗色系，配清秀原生系统字体 |
| **深空黑曜**     | `palette: "obsidian"`      | `#111114` | `#1A1A1E` | Codex 四层暗色明度阶梯，高对比度代码阅读配色          |
| **暖炭玄岩**     | `palette: "warm"`          | `#121110` | `#1C1B19` | 暖炭褐底色，低蓝光夜间配色                            |
| **白昼冷晶**     | `lightPreset: "crystal"`   | `#E8EEF6` | `#F4F7FB` | 冷调浅灰蓝侧栏与高明度工作区                          |
| **暖白画册**     | `lightPreset: "alabaster"` | `#EBE6DC` | `#F6F4EE` | 暖白纸色背景，柔和对比度浅色配色                      |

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

## 快速安装与使用说明

### 1. 安装与启动

- **方式一：直接下载安装包（推荐）**：前往 [**Releases 页面**](https://github.com/285878535/better-antigravity/releases/latest) 按系统下载：
  - **Windows（`x64`）**：运行 **`obsidian-prism-installer.exe`** 一键安装（会自动为 Antigravity 快捷方式补全 `--remote-debugging-port=0` 启动参数并部署后台守护，之后通过桌面/开始菜单快捷方式启动 Antigravity 即可生效）。
  - **macOS（通用版）**：打开 **`Obsidian-Prism-macOS-universal.dmg`**（Apple Silicon + Intel 通用），安装后通过 **`~/Applications/Better Antigravity.app`** 启动。
  - **Linux**：解压 **`obsidian-prism-linux-portable.tar.gz`** 按内附脚本安装。
- **方式二：源码一键安装（macOS / Windows / Linux 通用，需 Node.js >= 22）**：
```bash
git clone https://github.com/285878535/better-antigravity.git
cd better-antigravity
npm run install:plugin
```

- **macOS 启动方式**：安装完成后会自动生成 **`~/Applications/Better Antigravity.app`**（可拖到程序坞 Dock），以后通过它启动即可无损加载插件。
- **更新插件**：在项目目录执行 `git pull && npm run install:plugin`，自动热同步并重启后台 Daemon，无需重启 Antigravity。
- **一键卸载**：执行 `npm run remove` 即可完整还原官方原貌。

### 2. 日常使用
- **打开插件设置**：点击左上角侧边栏「自定义扩展」下方的 **Better Antigravity** 入口，右侧实时预览抽屉会滑出，可随时切换主题（如 Harness 石墨）、语言、用户气泡背景及各模块开关。
- **顶部快捷入口**：点 **Git 分支** 切换/新建分支；点 **文件夹图标**（`Cmd+Shift+E`）开关内置 Mini IDE；点 **`>_`**（``Ctrl+` `` / `Cmd+J`）开关终端（右键 **`>_`** 直接用 iTerm2 / Terminal 打开）。
- **右键联动操作**：对话里的文件胶囊、「N 个文件已修改」卡片行、侧栏项目 `⋮` 菜单均可右键 **「在内置 IDE 中显示」**；Mini IDE 目录树内右键支持新建、剪切/复制/粘贴、重命名、删除、在访达中显示及引入对话。
- **拖放建项目 & 侧栏调宽**：直接从访达拖文件夹到左侧边栏即可自动建项目并开新对话；拖动左侧边栏右边框可自由调宽或收起/展开。

## 开源协议

本项目遵循 **GNU General Public License v3.0 only**（[`LICENSE`](../LICENSE)），上游署名与变更记录见 [`NOTICE`](../NOTICE) 与 [`THIRD_PARTY_NOTICES.md`](../THIRD_PARTY_NOTICES.md)。
