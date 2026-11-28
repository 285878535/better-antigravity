# Obsidian Prism Roadmap & Channel Registry / 路线图与通道预约

> **Current Release Status / 当前版本状态灯**
>
> 🟡 **v1.0.8 Release Stabilization / v1.0.8 正式版收口稳定期**
>
> Only bug fixes, Antigravity host compatibility adaptations, and Class-A zero-degradation performance optimizations are accepted during `v1.0.8` stabilization. All new feature proposals, new on-demand channels, and major UI changes are queued for **`v1.0.9-beta.1`**.
> *当前阶段仅接收 Bug 修复、Antigravity 宿主兼容适配与 A 类真实性能减负（Zero-Regression / Zero-Quality-Loss）；所有新功能提案、新按需通道与 UI 大改统一排入 `v1.0.9-beta.1`。*

---

## 1. Scope & Non-Goals / 核心定位与边界

**Obsidian Prism** follows a disciplined, restrained engineering philosophy — focusing limited maintenance bandwidth on core optical craft and runtime reliability:

- **Core Focus / 核心聚焦**:
  1. **Optical Craft & Motion Order**: 4 dark & daylight themes, damped spring choreography, lightweight WebGL2 optical accents, and isolated Shadow DOM / `#ag-prism-overlay-portal` overlays. *(光学质感与动效秩序：4 套深浅配色、弹簧动效与隔离浮层)*
  2. **Zero-Degradation Lightweight Performance**: Keep 300Hz fluidity and frosted glass intact in default tiers via compile-time flattening, on-demand channels (`0 B` when off), `OffscreenCanvas` workers, and hot-path pruning. *(性能轻量与零负优化：默认档坚守 300Hz 与毛玻璃质感，关闭态 0 B)*
  3. **9-Locale First-Class Support**: Full-stack synchronized coverage across `en` / `zh-CN` / `zh-TW` / `ja` / `ko` / `es` / `fr` / `de` / `tr` (`0` CJK characters in non-CJK locales). *(9 语种一等公民体验，非 CJK 语种 0 汉字)*
  4. **Telemetry & Core Workbench Interaction**: 512K context vial, dual-window quota forecasts, effort slider, 2D/3D periodic model picker, Omni viewer, thought translator, slash commands, and workbench enhancements. *(上下文遥测与核心工作台增效)*

- **Non-Goals / 明确不做的事** (Proposals crossing these boundaries stay outside the main repository; downstream `GPL-3.0-only` forks or independent companion tools are welcome):
  1. **Never patch host binaries or open host SQLite DBs**: Never touch `app.asar` or host executables, and never open `state.vscdb` or live `conversations/*.db`. *(不触碰宿主安装包与数据库)*
  2. **No multi-account auth hijacking or token-pool orchestration**: Never hijack login sessions, distribute token pools, or bypass platform limits. *(不接管账号认证与多开调度)*
  3. **Zero runtime npm dependencies**: Keep `0` third-party `node_modules` dependencies in `package.json`; rely strictly on Node >= 22 built-ins and standard Web APIs. *(不引入运行期 npm 依赖)*
  4. **No bloated cross-domain panels inside `Channel 1`**: Refuse heavy editors, unrelated workflows, or high-maintenance external service panels inside core runtime `Ch1`. *(不堆叠小众高耦合重功能进核心包)*

---

## 2. On-Demand Channel Registry / 按需通道槽位登记表 (`src/channels/registry.cjs`)

To prevent channel collisions and core bundle bloat, every injected module is governed by [`src/channels/registry.cjs`](../src/channels/registry.cjs) as the single source of truth and enforced by [`test/gates/bundle-budget.test.mjs`](../test/gates/bundle-budget.test.mjs):

- **Core Entry `Ch1` (Core Runtime)**: Hard ceiling **`< 390,000 B`** (W6 ratchet `<= 389,200 B`; `crystal-prism-core.js` resides in `Ch14`, current baseline `auto = 378,896 B`). Non-first-paint heavy modules must never be added to `Ch1`. *(主入口硬上限 `< 390,000 B`，严禁塞入非首屏重模块)*
- **Allocated On-Demand / Deferred Channels (17 channels total: `Ch2`–`Ch17`, incl. `Ch4.5`)**:

| Channel | ID | Module Label | Tier | Primary Config Keys | Budget (`budgetBytes`) | Default State |
| --- | --- | --- | --- | --- | --- | --- |
| `Ch2` | `omni` | Omni File Viewer | `core` | `omniModule`, `linkTarget` | `81,920 B` (`80 KB`) | `on` |
| `Ch3` | `sidebar` | Sidebar Studio | `core` | `sidebarStudio` | `147,456 B` (`144 KB`) | `off` |
| `Ch4` | `hostI18n` | Host UI Localization | `i18n` | `hostLocalization`, `language` | `573,440 B` (`560 KB`) | `auto` (on-demand) |
| `Ch4.5` | `swarmI18n` | Swarm Board Localization (`oopif-swarm`) | `i18n` | `hostLocalization`, `language` | `49,152 B` (`48 KB`) | `auto` (on-demand) |
| `Ch5` | `thought` | Thought Stream Translator | `addon` | `thoughtTranslate`, `thoughtTrigger`, `thoughtView` | `163,840 B` (`160 KB`) | `off` |
| `Ch6` | `inlineDiff` | Inline Diff Preview | `core` | — | `57,344 B` (`56 KB`) | `on` |
| `Ch7` | `wallpaper` | Background Wallpaper Studio | `studio` | — | `65,536 B` (`64 KB`) | On-demand mount |
| `Ch8` | `periodicPicker` | Periodic Model Picker (2D default / 3D optional) | `studio` | `periodicModelPicker` | `839,680 B` (`820 KB`) | `on` (`standard` 2D) |
| `Ch9` | `settings` | Settings Panel & Full Locales (`on-demand-rpc`) | `addon` | `language`, `performanceMode`, `homeGlow`, `projectPartitions`, etc. | `512,000 B` (`500 KB`) | Modal on-demand |
| `Ch10` | `mascot` | Dual Mascot Rig | `addon` | `mascot` | `131,072 B` (`128 KB`) | `crab` (`on`) |
| `Ch11` | `suggester` | Prompt Suggester | `addon` | — | `73,728 B` (`72 KB`) | `on` |
| `Ch12` | `homeStudio` | Home Studio Dashboard | `studio` | `homeLayout` | `57,344 B` (`56 KB`) | `studio` (`on`) |
| `Ch13` | `telemetry` | Telemetry Bar & Physical Vial | `runtime` | `telemetryModule`, `telemetryQuotaMode`, `language` | `131,072 B` (`128 KB`) | `auto` |
| `Ch14` | `effortSlider` | Reasoning Effort Slider (incl. `crystal-prism-core.js`) | `runtime` | `effortSliderModule`, `effortMemory` | `131,072 B` (`128 KiB`, ~`119,131 B`) | `auto` |
| `Ch15` | `workbenchEnhancer` | Workbench Deep-Surface Enhancer | `runtime` | `sidebarNavFold`, `scrollBottomMotion`, `sidebarRestyle`, `motionLevel` | `57,344 B` (`56 KB`) | `on` |
| `Ch16` | `contextMenu` | Context Menu & `/btw` Side Chat | `runtime` | `contextMenu`, `language`, `motionLevel` | `28,672 B` (`28 KB`) | `on` |
| `Ch17` | `projectPartitions` | Project Partitions 3-Level Hierarchy | `addon` | `projectPartitions`, `language` | `65,536 B` (`64 KB`) | `off` (`0 B`) |

### `Ch18+` Channel Reservation Rules / `Ch18+` 预约与准入规则

1. **Issue / RFC First**: Any proposal touching **> 3 files** or adding a **`Ch18+` on-demand channel** **MUST first submit a GitHub Issue / RFC** to align on product necessity, Non-Goals, config keys, and byte budget before implementation, and receive an assigned channel slot from maintainers. *(先领号，再开工：>3 文件新功能或新增 `Ch18+` 通道须先提 Issue/RFC 对齐并领号)*
2. **Pause Policy for Unaligned Large PRs**: Large feature PRs opened without prior direction alignment and slot reservation will be paused without a review schedule to protect architecture hygiene and maintainer bandwidth. *(未对齐大 PR 暂停评审且不承诺排期)*
3. **Triple-Zero Off-State Requirement**: Every new channel must register a cleanup handler in [`src/channels/channel-teardowns.cjs`](../src/channels/channel-teardowns.cjs) and guarantee **0 compile, 0 inject, and 0 resident memory** when disabled. *(关闭态三零硬要求：0 编译、0 注入、0 常驻内存)*

---

## 3. Release Cadence & Community Governance / 发版节奏与社区协作契约

1. **Batched Train Cadence (Post-`v1.0.8` Stable)**:
   - **Emergency Hotfix**: Reserved strictly for **user data loss**, **high-severity security vulnerabilities**, or **host-update startup crashes**. *(仅限数据丢失、高危安全漏洞、启动崩死三类火情)*
   - **Regular Beta Trains**: Routine bug fixes and enhancements ship in batched Beta trains every **2–4 weeks** to avoid disruptive update churn. *(常规修复与新功能按 2~4 周攒批发布 Beta 班车)*
2. **GitHub Discussions for Ideas & Showcases**:
   - Long-term direction, early RFC pitches, custom wallpaper/theme showcases, and Q&A belong in **GitHub Discussions**; confirmed bugs and slotted channel proposals move to Issues. *(想法预沟通、展示与问答优先使用 Discussions)*
3. **Invited Reviewers & Code Signing Governance (SignPath Security)**:
   - Long-term contributors familiar with the architecture constitution are welcome as **Invited Reviewers** for PR pre-review and cross-platform verification.
   - Official releases and code signing are governed centrally by maintainers under [`docs/CODE_SIGNING_POLICY.md`](./CODE_SIGNING_POLICY.md) (SignPath Foundation supply-chain security policy). *(特邀评审与 SignPath 代码签名治理)*

---

## 4. Governance References / 相关治理文档

- Architecture Constitution & 10 Laws: [`.github/ARCHITECTURE.md`](../.github/ARCHITECTURE.md)
- AI Contribution & Human Accountability Policy: [`.github/AI_POLICY.md`](../.github/AI_POLICY.md)
- AI & Human Contributor Contract: [`AGENTS.md`](../AGENTS.md)
- Contributing Guide & Dual-Gate PR Review: [`.github/CONTRIBUTING.md`](../.github/CONTRIBUTING.md)
- Architecture Decision Records (ADRs): [`docs/adr/README.md`](./adr/README.md)
- Host Compatibility Matrix: [`docs/host-compat/matrix.md`](./host-compat/matrix.md)
- Code Signing Policy: [`docs/CODE_SIGNING_POLICY.md`](./CODE_SIGNING_POLICY.md)
- Community Contributors: [`docs/CONTRIBUTORS.md`](./CONTRIBUTORS.md)
