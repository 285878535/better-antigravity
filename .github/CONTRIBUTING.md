# 贡献指南 / Contributing to Obsidian Prism

> **架构宪法 / Architecture Constitution**：开工修改代码或提交 PR 前，请先阅读仓库最高工程规范 **[`.github/ARCHITECTURE.md`](./ARCHITECTURE.md)**（涵盖零依赖 `L0→L4` DAG、体积棘轮、25 处单一版本源、防杀软与宿主安全红线、9 语种规范及 6 套 28 项自动化适应度门禁）、**[AI 贡献政策](./AI_POLICY.md)**、**[路线图与通道预约表](../docs/ROADMAP.md)** 与 **[`AGENTS.md`](../AGENTS.md)**（300Hz 体验红线与交卷核验表）。

感谢你为 **Obsidian Prism（黑曜棱镜）** 贡献代码、问题复现与改进建议！

## 环境要求

- **Node.js >= 22.0.0**（仅使用内置 `fetch`、`WebSocket`、`node:sqlite` 与 `node:test`，**保持 0 运行时 npm 依赖**）。

## 社区准入与协作规范（必读）

### 1. 先开 Issue / RFC 领号，再写大功能 PR
- **当前处于 `v1.0.8` 正式版收口稳定期**：仅接收 Bug 修复、宿主兼容适配与 A 类性能减负；新功能与 UI 大改统一排入 `v1.0.9-beta.1`，详见 [`docs/ROADMAP.md`](../docs/ROADMAP.md)。
- **禁止盲目写大 PR 撞号**：任何 **改动超过 3 个文件的新功能** 或 **需要新增 `Ch18+` 按需通道** 的开发，动手前**必须先开 Issue / RFC 对齐方向**，确认不触及 Non-Goals 并由维护者分配通道槽位；未经对齐直接提交的大型功能 PR **将暂停评审且不承诺排期**。
- **新 Bug 请单开新 Issue**：遇到新问题或新回归时，请提交一份新的 [Bug Report](./ISSUE_TEMPLATE/bug_report.yml)（附版本、系统与复现日志），**勿在已关闭或已修复的旧 Issue 下追报**，以便精准分诊与追踪。
- **AI 辅助贡献披露与人类负责**：允许合理借助 AI 工具提效，但提交者必须遵守 **[`.github/AI_POLICY.md`](./AI_POLICY.md)**——在 PR 中如实披露 AI 工具与范围，本人通读理解所有改动并能脱离 AI 独立解释，拒绝纯 AI 对线或未经对齐的大段代码倾倒。

### 2. PR 双闸门审查机制
所有社区 Pull Request 均须通过两道审查闸门：
1. **第一闸门（产品与架构审查）**：评估产品必要性与克制边界（是否符合 [`docs/ROADMAP.md`](../docs/ROADMAP.md) 定位）、长期维护税、按需通道隔离度（开关 `off` 须 `0 B`）以及视觉克制度；
2. **第二闸门（代码、安全与 300Hz 体验红线）**：核对四防安全边界（0 `innerHTML`、0 `:has(`、CDP 白名单、不触碰 `app.asar` / 宿主 `.db`）、6 套 28 项自动化门禁，以及 **300Hz 体验红线**（严禁默认档低帧 `steps()`、默认砍核心毛玻璃/滚轮闪屏、切窗冻死宿主运行圈或破坏 `sticky` 的 `content-visibility: auto` 等 C 类负优化）。

### 3. 门禁不可篡改锁与预算规则
- **严禁篡改 `test/gates/*`**：不得在 PR 中放宽字节/行数阈值、删除安全或架构断言、或向 `LEGACY_*` / `ALLOWED_*` 白名单塞入新条目。
- **严禁暴力压扁或混淆源码凑预算**：必须通过真实的模块化拆分、按需通道下沉或逻辑精简满足预算（`Ch1 < 390,000 B`，W6 棘轮 `<= 389,200 B`），严禁手工删空格/压扁/混淆可读源码来绕过预算检测。

### 4. 安全集成与署名机制说明
- 为确保 [代码签名合规](../docs/CODE_SIGNING_POLICY.md) 与门禁零回归，维护者会对合并入主分支的社区贡献执行**安全拆拣、边界加固与全量测试复验**；
- 无论直接合并还是拆拣加固，项目都会严格保留原贡献者的 **`Co-authored-by:` Git 提交署名**，并在 [`docs/CONTRIBUTORS.md`](../docs/CONTRIBUTORS.md) 与 [`CHANGELOG.md`](../CHANGELOG.md) 中永久致谢记录。

## 仓库目录规范（参考 RFC #69）

- **根目录**：仅保留核心元数据（`README.md`、`README.en.md`、`CHANGELOG.md`、`LICENSE`、`NOTICE`、`THIRD_PARTY_NOTICES.md`、`CITATION.cff`、`package.json`、`plugin.json`、`config.example.json`、`AGENTS.md`）及白名单锁定的存量运行时模块；**请勿向根目录新增散落文档、脚本或临时文件**。
- **`.github/`**：GitHub 工作流、Issue/Discussion/PR 模板，以及架构/贡献/AI 协作/行为准则/安全治理文档（`ARCHITECTURE.md`、`CONTRIBUTING.md`、`AI_POLICY.md`、`CODE_OF_CONDUCT.md`、`SECURITY.md`、`labeler.yml`、`release-drafter.yml`）。
- **`docs/`**：路线图与通道预约（`docs/ROADMAP.md`）、贡献者名录（`docs/CONTRIBUTORS.md`）、代码签名策略（`docs/CODE_SIGNING_POLICY.md`）、ADR 决策卡（`docs/adr/README.md`）与宿主兼容性矩阵（`docs/host-compat/matrix.md`）。
- **`scripts/`**：打包构建脚本、测试运行器（`scripts/run-tests.mjs`）、版本同步器（`scripts/bump-version.mjs`）及 Windows 辅助批处理（`scripts/win/*.bat`）。
- **`src/`、`sidecars/` & `vendor/`**：分层核心库（`.cjs` / `.mjs`）、原生后台守护进程与 17 条独立按需通道模块。
- **`test/`**：
  - `test/helpers/`：公共测试夹具（如 `test/helpers/mini-dom.mjs`，请直接复用而非复制粘贴 DOM mock）。
  - `test/gates/`：6 套 28 项仓库结构、架构、体积、安全、9 语种与性能门禁（`npm run test:gates`）。
  - **测试命名约定**：新增回归测试请**优先追加到对应模块域的测试文件**，或按模块域命名（如 `settings-panel.test.mjs`）；**禁止新增 `v10x-*` / `w*-*` / `issueXX-*` 按版本号或单号命名的碎片测试文件**（CI 门禁会自动校验）。

## 本地开发与验证命令

```bash
# 1. 秒级运行 6 套 28 项宪法适应度门禁
npm run test:gates

# 2. 校验 25 处静态版本锚点与 CHANGELOG 格式
npm run version:check

# 3. 快速开发测试循环（跳过重型安装包打包/长时沙盒用例）
npm run test:fast

# 4. 运行完整零依赖测试套件（提交 PR 前必跑）
npm test

# 5. 启动本地 4 主题光学调试工作台 (127.0.0.1:4321)
npm run workbench

# 6. 安装并热部署至本机 Antigravity 插件目录
npm run install:plugin
```

## Pull Request 自检清单

1. 若为 `> 3` 文件新功能或新增按需通道，已提前阅读 [`docs/ROADMAP.md`](../docs/ROADMAP.md) 并通过 Issue / RFC 完成方向对齐与通道领号。
2. 已阅读 [`.github/AI_POLICY.md`](./AI_POLICY.md)，在 PR 描述中如实披露 AI 使用情况并能独立解释全部变更逻辑。
3. 保持运行时 **0 外部依赖**（纯 Node >= 22 内置能力 + 浏览器原生 Web API）。
4. 所有修改文件保持 **UTF-8 无 BOM + LF 换行**；`style.css` 保持 **纯 ASCII、0 `:has(`、括号配平**；`Ch1` 全 **9 语种（含 `tr`）** + `auto` 编译体积 **`< 390,000 B`（W6 棘轮 `<= 389,200 B`）**，且未擅改 `test/gates/*` 或暴力压扁源码凑预算。
5. 非 CJK 语种（`en`/`ko`/`es`/`fr`/`de`/`tr`）保持 **0 汉字**，0 `yue` 独立词典，0 禁用词。
6. 严格遵守 **300Hz 体验红线**（Wave P3 无回退红线：禁绝 C 类负优化），且严禁提交明文 API Key、私有内网地址、个人本机路径或编译后的 `.exe` / `.dmg` 二进制。
7. 保留 `GPL-3.0` 协议与 `NOTICE` / `THIRD_PARTY_NOTICES.md` 完整致谢链，并确保 `npm run test:gates`、`npm run version:check` 与 `npm test` 全量 `0 fail`。
