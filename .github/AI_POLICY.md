# AI Contribution Policy / AI 贡献与协作政策

> **核心原则 / Core Principle**
> Obsidian Prism 欢迎合理使用 AI 工具辅助研发与排障提效，但**代码所有权、可读性理解与责任边界永远归属于提交者本人**。本政策参考 Ghostty 与 LLVM 社区实践制定，适用于所有社区 Pull Request、Issue 与技术讨论。
> *Obsidian Prism welcomes pragmatic use of AI tools to accelerate development and triage, while keeping ownership, comprehension, and accountability strictly human. Inspired by Ghostty and LLVM policies, this document applies to all community PRs, Issues, and Discussions.*

---

## 1. 不反对工具提效，但必须如实披露 / Tool-Agnostic & Mandatory Disclosure

- **允许辅助，拒绝隐瞒**：你可以使用 Claude、Codex、Gemini、Copilot 或本地模型辅助检索代码、起草补丁、补充多语种翻译或编写单元测试；
- **PR 必须披露范围**：任何由外部提交的 Pull Request，必须在 [PR 模板](./pull_request_template.md) 中**明确勾选并如实说明**所使用的 AI 工具及辅助范围（例如：仅用于单测/翻译、局部重构、或由 AI 辅助生成初稿并经人工逐行重写与实测）；
- **Bug 反馈与分析**：若 Issue 中的日志分析或复现总结借助了 AI，也请在提交表单中如实勾选说明，并亲自核实每一条环境版本号与报错摘要。

---

## 2. 人类提交者负全责与脱离 AI 解释能力 / Human Accountability & Comprehension

无论补丁是否借助 AI 生成，**提交 PR 的人类贡献者对每一行变更负 100% 责任**：

1. **本人已通读并理解**：提交者必须亲自通读、理解并审核自己提交的每一行代码、CSS 规则与配置变更，绝不能“生成即推送（prompt-and-push）”；
2. **脱离 AI 独立解释**：在评审过程中，贡献者**必须能够不依赖 AI 即时生成回复，用自己的话清晰解释**修改的动机、控制流、边界条件、性能影响以及是否触及 [`.github/ARCHITECTURE.md`](./ARCHITECTURE.md) 约束；
3. **本地实测先于提交**：提交前必须在本地真实运行并确认通过 `npm run test:gates`、`npm run version:check` 与 `npm test`，并遵循 [`AGENTS.md`](../AGENTS.md) 中的 300Hz 体验红线与 9 语种规范。

---

## 3. 明确拒绝的提交行为 / What Will Be Closed Without Merge

为保护维护者评审带宽与仓库长期健康，以下行为将被直接礼貌关闭或暂停评审：

1. **AI 对线与低信噪比灌水**：在 Issue / PR 评论区直接复制粘贴 AI 生成的长篇辩论、模板化客套话或虚构事实与维护者对线；
2. **未对齐方向直接倾倒高耦合代码**：涉及 `> 3` 文件的新功能或新增 `Ch18+` 按需通道时，未经 [`docs/ROADMAP.md`](../docs/ROADMAP.md) 对齐与领号，直接甩出大段 AI 生成的高耦合代码；
3. **绕过门禁或压扁源码**：擅自放宽 `test/gates/*` 阈值、删除安全/架构断言、往白名单塞入豁免项，或通过删空格/混淆压扁源码来凑体积预算；
4. **幻觉引用与未验证改动**：包含不存在的 API、未在本地实跑验证、或混入无关格式重写与私密路径/密钥的补丁。

---

## 4. 核心维护者的审计与集成权 / Maintainer Tooling & Integration Authority

- **独立工具使用权**：项目核心维护者在架构演进、多维度代码审计、回归验证、发版运维与双仓治理中，保留独立使用各类自动化与 AI 辅助工具的权利；
- **安全拆拣与加固**：为确保 [代码签名合规](../docs/CODE_SIGNING_POLICY.md) 与门禁零回归，维护者有权对社区 PR 执行安全拆拣（cherry-pick）、边界加固与全量测试复验后合入主分支，同时严格保留原作者的 `Co-authored-by:` Git 提交署名并在 [`docs/CONTRIBUTORS.md`](../docs/CONTRIBUTORS.md) 致谢。
