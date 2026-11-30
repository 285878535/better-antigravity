# Better Antigravity

[English](../README.md) | **简体中文**

为 Google Antigravity 打造的轻量、无损 IDE 工作台与视觉增强插件，基于上游开源项目 [RMvdesi/obsidian-prism](https://github.com/RMvdesi/obsidian-prism)（`GPL-3.0-only`）二次开发。

- 零修改 `Antigravity.app`（`app.asar`）与宿主数据库
- 运行期 CDP 无损注入，支持热同步更新与一键彻底卸载还原
- 所有新增功能均配有可视化独立开关，随时按需启用或关闭

> **上游致谢与免责声明**
>
> 本项目基于 [@RMvdesi](https://github.com/RMvdesi) 的 [Obsidian Prism](https://github.com/RMvdesi/obsidian-prism) 二次开发，继续遵循 [`GPL-3.0-only`](../LICENSE) 协议开源，完整保留上游署名与修改声明（详见 [`NOTICE`](../NOTICE) 与 [`THIRD_PARTY_NOTICES.md`](../THIRD_PARTY_NOTICES.md)）。Better Antigravity 为独立社区开源项目，与 Google LLC 无任何隶属或背书关系。

---

## 核心特色功能

### 1. 主题配色与视觉层级
- **Harness 石墨主题（`palette: "harness"`）**：1:1 还原 DeepSeek Harness 暗色冷石板体系（`#222427` 侧边栏、`#151517` 主画布、`#464A4D` 新建会话主按钮、`#2C2C2E` 悬浮输入框）与 macOS 原生无衬线字体，同时完全响应分割线、圆角、强调色、紧凑侧栏等全部自定义设置。
- **Codex 风格暗色四层明度阶梯（`surfaceHierarchy`）**：侧栏、主画布、浮起卡片/输入框、内凹代码块层次分明。
- **1px 清晰分割线（`borderContrast`）**：为侧边栏、顶部栏、消息卡片和代码块提供利落的 1px 视觉边界。
- **清爽行内代码配色（`inlineCodeStyle`）**：提供中性灰、冰蓝、柔和青三套配色，替代暗色模式下刺眼的亮黄行内代码。
- **本地 `custom.css` 自定义主题**：在 `~/.gemini/config/plugins/obsidian-prism/custom.css` 中写入自定义样式即可自动加载并热刷新，升级或重装时自动保留。

### 2. Mini VS Code 项目工作台（`miniIdeModule`）
- **真分屏零遮挡**：点击顶部栏 **`Files`** 按钮或按 **`Cmd+Shift+E`** 打开，自动将中间对话区与输入框平滑推挤收窄（0 像素遮挡），支持拖拽左边缘调宽与一键全宽。
- **完整项目目录树**：左侧懒加载整个项目文件夹，支持实时搜索文件名、彩色语言类型小标（`V` / `TS` / `JS` / `#` / `{}` / `M` 等）以及 `git status` 状态着色（`M` / `U` / `A` / `D` 与目录变更圆点）。
- **VS Code Dark+ 语法高亮**：右侧多 Tab 代码预览器，原生支持 **`.vue`**（分别高亮 `<template>` / `<script>` / `<style>`）、`.ts/.tsx/.js/.jsx`、`.css/.scss`、`.html`、`.json`、`.md`、`.py`、`.go`、`.rs` 等主流语言，彻底告别 `.vue` 全白。
- **直接编辑与保存**：支持切换「编辑 / 预览」模式，带同步滚动行号槽、`Tab` 缩进、未保存圆点 `●` 以及 **`Cmd+S` / `Ctrl+S`** 快捷保存（保存后自动刷新目录树 Git 状态）。
- **右键插入对话输入框（`@文件名#L行号`）**：在代码区选中代码右键，可将 `@相对路径#L起-L止` 连同代码块一键插入对话输入框，未选中时直接插入 `@相对路径`。

### 3. 顶部栏 Git 分支切换器（`gitBranchBar`）
- 在顶部标题栏实时展示当前项目 Git 分支胶囊。
- 点击弹出 VS Code 同款 QuickPick 面板，支持模糊搜索切换分支、新建分支、基于指定分支新建或分离头（detached HEAD）检出。

### 4. 一键终端（`quickTerminalModule`）
- 顶部栏新增 **`>_`** 按钮，并支持 **`Ctrl+\``** / **`Cmd+J`** 快捷键，一键展开、切回或收起 Antigravity 内置终端（告别 3 步点击）。
- 右键点击 **`>_`** 按钮，直接调用系统外部终端（优先 `iTerm2`，否则 `Terminal.app`）在当前项目根目录打开。

### 5. 高效交互与独立设置抽屉
- **右侧无遮罩实时预览设置抽屉**：在左上角「自定义扩展」下方提供独立 **Better Antigravity** 入口，点开后贴右侧滑出（不压暗、不遮挡主界面），边调样式边看实时效果；支持搜索过滤、按住眼睛图标透视主界面，以及一键切换居中双栏模式。
- **统一文件右键菜单「在项目里查看」**：左键保留官方原生预览 / Review；右键任意文件胶囊可一键在 Mini VS Code 中打开并自动逐级展开父目录高亮定位。
- **对话文件悬浮完整路径（`filePathTooltip`）**：鼠标移入对话中的文件引用，立即弹出 Codex 风格圆角气泡显示完整文件路径与行号范围。

### 6. 已修复的上游问题
- 修复引用内容后平滑光标错位停在引用芯片最前面（`#210`）。
- 修复 Sidebar Studio Chat 模式勾选 MCP 服务后报错 `unknown component: tool "call_mcp_tool" not found in registry`（`#214`）。
- 修复 SSH 远端与本地双窗口同时打开时 5h 额度串账号问题（`#199`）。
- 放开 Chat 模式选用 Claude 模型并修复动态模型说明字段丢失（`#212`）。
- 补齐本地 `custom.css` 编译加载与缓存自动失效支持（`#85`）。

---

## 快速安装

```bash
git clone https://github.com/285878535/better-antigravity.git
cd better-antigravity
npm run install:plugin
```

- **修改代码后热同步到本机**：`npm run install:plugin`
- **一键卸载还原官方原貌**：`npm run remove`

## 开源协议

本项目遵循 **GNU General Public License v3.0 only**（[`LICENSE`](../LICENSE)），上游署名与变更记录见 [`NOTICE`](../NOTICE) 与 [`THIRD_PARTY_NOTICES.md`](../THIRD_PARTY_NOTICES.md)。
