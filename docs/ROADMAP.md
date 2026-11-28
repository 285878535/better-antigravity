# Obsidian Prism Roadmap & Channel Registry / 路线图与通道预约

> **当前版本状态灯 / Current Release Status**
>
> 🟡 **v1.0.8 正式版收口稳定期 / v1.0.8 Release Stabilization**
>
> 当前阶段**仅接收 Bug 修复、Antigravity 宿主兼容适配与 A 类真实性能减负**（Zero-Regression / Zero-Quality-Loss）；所有新功能提案、新按需通道与 UI 大改统一排入 **`v1.0.9-beta.1`**。
> *Only bug fixes, host compatibility adaptations, and Class-A performance optimizations are accepted during v1.0.8 stabilization. All new features, new channels, and major UI changes are queued for `v1.0.9-beta.1`.*

---

## 1. 核心定位与 Non-Goals / Scope & Non-Goals

**Obsidian Prism（黑曜棱镜）** 坚持「克制精炼派」工程路线，只把有限的维护预算投入到最核心的体验：

- **Core Focus / 核心聚焦**：
  1. **光学质感与动效秩序（Optical Craft）**：4 套深浅配色主题、弹簧动效编排、WebGL2 轻量视觉细节与 Shadow DOM / `#ag-prism-overlay-portal` 隔离渲染；
  2. **性能轻量与零负优化（Lightweight Performance）**：默认档坚守 300Hz 丝滑与毛玻璃质感，通过编译期扁平化、按需通道、OffscreenCanvas Worker 与热路径剪枝实现真减负，关闭态 `0 B`；
  3. **9 语种一等公民体验（9-Locale Experience）**：`zh-CN` / `zh-TW` / `en` / `ja` / `ko` / `es` / `fr` / `de` / `tr` 全栈同步覆盖（非 CJK 语种 0 汉字）；
  4. **上下文遥测与核心交互（Telemetry & Core Interaction）**：512K 试管遥测、推理滑块、Omni 检视台、思考流转译、快捷指令与工作台增效。

- **Non-Goals / 明确不做的事**（违反以下边界的需求不进入主仓，鼓励基于 `GPL-3.0-only` Fork 或以独立外部伴侣工具协作）：
  1. **不触碰宿主安装包与数据库**：永不修改 `app.asar` 或宿主可执行二进制，永不打开宿主 `state.vscdb` 或在线 `conversations/*.db`；
  2. **不接管账号认证与多开调度**：不实现多账号登录态劫持、Token 池分发、防封号绕过或外部多开编排；
  3. **不引入运行期 npm 依赖**：`package.json` 保持 `0` 运行期第三方 `node_modules` 依赖，仅使用 Node >= 22 内置能力与浏览器原生 Web API；
  4. **不堆叠小众高耦合重功能进核心包**：拒绝将跨领域重型编辑器/工作流/外部服务面板硬塞进主包 `Channel 1` 或增加高频维护税；此类需求欢迎通过 Fork 或独立本地伴侣进程解耦协作。

---

## 2. 按需通道槽位登记表 / On-Demand Channel Registry (`src/channels/registry.cjs`)

为彻底消灭通道撞号与主包膨胀内耗，所有前端注入均受 [`src/channels/registry.cjs`](../src/channels/registry.cjs) 单一真相源与 [`test/gates/bundle-budget.test.mjs`](../test/gates/bundle-budget.test.mjs) 硬预算约束：

- **主入口 `Ch1`（Core Runtime）**：硬上限 **`< 390,000 B`**（W6 棘轮 `<= 389,200 B`，`crystal-prism-core.js` 已归位 `Ch14`，当前实测 `auto = 374,303 B`），严禁将非首屏重模块塞入 `Ch1`；
- **已占用按需/延迟通道（共 17 条：`Ch2` ~ `Ch17`，含 `Ch4.5`）**：

| 通道号 | ID | 模块名称 / Label | 分层 Tier | 主要配置键 / Config Keys | 预算上限 (`budgetBytes`) | 默认状态 |
| --- | --- | --- | --- | --- | --- | --- |
| `Ch2` | `omni` | Omni File Viewer | `core` | `omniModule`, `linkTarget` | `81,920 B` (`80 KB`) | `on` |
| `Ch3` | `sidebar` | Sidebar Studio | `core` | `sidebarStudio` | `147,456 B` (`144 KB`) | `off` |
| `Ch4` | `hostI18n` | Host UI Localization | `i18n` | `hostLocalization`, `language` | `573,440 B` (`560 KB`) | 按需 (`auto`) |
| `Ch4.5` | `swarmI18n` | Swarm Board Localization (`oopif-swarm`) | `i18n` | `hostLocalization`, `language` | `49,152 B` (`48 KB`) | 按需 (`auto`) |
| `Ch5` | `thought` | Thought Stream Translator | `addon` | `thoughtTranslate`, `thoughtTrigger`, `thoughtView` | `163,840 B` (`160 KB`) | `off` |
| `Ch6` | `inlineDiff` | Inline Diff Preview | `core` | — | `57,344 B` (`56 KB`) | `on` |
| `Ch7` | `wallpaper` | Background Wallpaper Studio | `studio` | — | `65,536 B` (`64 KB`) | 按需挂载 |
| `Ch8` | `periodicPicker` | Periodic 3D Model Picker | `studio` | `periodicModelPicker` | `839,680 B` (`820 KB`) | `on` |
| `Ch9` | `settings` | Settings Panel & Full Locales (`on-demand-rpc`) | `addon` | `language`, `performanceMode`, `homeGlow`, `projectPartitions` 等 | `512,000 B` (`500 KB`) | 弹层按需 |
| `Ch10` | `mascot` | Dual Mascot Rig | `addon` | `mascot` | `131,072 B` (`128 KB`) | `crab` (`on`) |
| `Ch11` | `suggester` | Prompt Suggester | `addon` | — | `73,728 B` (`72 KB`) | `on` |
| `Ch12` | `homeStudio` | Home Studio Dashboard | `studio` | `homeLayout` | `57,344 B` (`56 KB`) | `studio` (`on`) |
| `Ch13` | `telemetry` | Telemetry Bar & Physical Vial | `runtime` | `telemetryModule`, `telemetryQuotaMode`, `language` | `131,072 B` (`128 KB`) | `auto` |
| `Ch14` | `effortSlider` | Reasoning Effort Slider (incl. `crystal-prism-core.js`) | `runtime` | `effortSliderModule`, `effortMemory` | `131,072 B` (`128 KiB`, 实测 `113,899 B`) | `auto` |
| `Ch15` | `workbenchEnhancer` | Workbench Deep-Surface Enhancer | `runtime` | `sidebarNavFold`, `scrollBottomMotion`, `sidebarRestyle`, `motionLevel` | `57,344 B` (`56 KB`) | `on` |
| `Ch16` | `contextMenu` | Context Menu & `/btw` Side Chat | `runtime` | `contextMenu`, `language`, `motionLevel` | `28,672 B` (`28 KB`) | `on` |
| `Ch17` | `projectPartitions` | Project Partitions 3-Level Hierarchy | `addon` | `projectPartitions`, `language` | `65,536 B` (`64 KB`) | `off` (`0 B`) |

### `Ch18+` 预约与准入规则 / Channel Reservation Rules

1. **先领号，再开工（Issue / RFC First）**：任何 **涉及 `> 3` 个文件的新功能** 或 **需要新增 `Ch18+` 按需通道** 的提案，动工前**必须先提交 GitHub Issue / RFC** 与维护者对齐产品必要性、Non-Goals 边界、配置键名及预算上限，并由维护者分配专属通道号；
2. **未对齐大 PR 暂停策略**：未经方向对齐与通道领号直接提交的大型新功能 PR，**将暂停评审且不承诺排期**，以保护仓库架构健康与评审带宽；
3. **关闭态三零硬要求**：所有新通道必须配齐 [`src/channels/channel-teardowns.cjs`](../src/channels/channel-teardowns.cjs) 卸载表达式，并确保关闭态 **0 编译、0 注入、0 常驻内存**。

---

## 3. 发版节奏与社区协作契约 / Release Cadence & Community Governance

1. **降频班车发版制（`v1.0.8` 正式版后）**：
   - **Hotfix 紧急发版**：仅限 **用户数据丢失**、**高危安全漏洞**、**宿主更新导致启动崩死** 三类火情立即发 Hotfix；
   - **常规 Beta 班车**：普通修复与新功能改进按 **2 ~ 4 周** 攒批发布 Beta 班车，避免高频碎版打扰用户；
2. **提案交流与展示（GitHub Discussions）**：
   - 长期方向探讨、功能 RFC 预沟通、自定义壁纸/工作流展示与经验交流欢迎使用 **GitHub Discussions**；确定纳入排期的缺陷与通道提案再转为 Issue 跟踪；
3. **特邀评审与代码签名治理（SignPath Security）**：
   - 欢迎长期稳定贡献且熟悉仓库宪法的社区伙伴作为**特邀社区评审（Invited Reviewer）**参与 PR 评审、方案预审与跨平台兼容性验证；
   - 正式发版与代码签名按 [`docs/CODE_SIGNING_POLICY.md`](./CODE_SIGNING_POLICY.md)（SignPath Foundation 代码签名与供应链安全策略）由维护者统一把关。

---

## 4. 相关治理文档 / Governance References

- 最高架构宪法与 10 条铁律：[`.github/ARCHITECTURE.md`](../.github/ARCHITECTURE.md)
- AI 贡献与人类责任政策：[`.github/AI_POLICY.md`](../.github/AI_POLICY.md)
- AI 与人类贡献者实战规范：[`AGENTS.md`](../AGENTS.md)
- 贡献指南与 PR 双闸门：[`.github/CONTRIBUTING.md`](../.github/CONTRIBUTING.md)
- 不可回退架构决策卡（ADR）：[`docs/adr/README.md`](./adr/README.md)
- 代码签名与发布合规：[`docs/CODE_SIGNING_POLICY.md`](./CODE_SIGNING_POLICY.md)
- 社区贡献者名录：[`docs/CONTRIBUTORS.md`](./CONTRIBUTORS.md)
