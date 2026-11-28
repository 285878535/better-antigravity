## Summary / 变更概述
- 

## Related Issue / RFC (关联 Issue / 通道预约号)
- Closes #

## Verification Checklist / 自检清单
- [ ] 已阅读 [`docs/ROADMAP.md`](../docs/ROADMAP.md)；若为 `> 3` 文件新功能或新增按需通道，已先开 Issue / RFC 对齐方向并获得通道号分配（`Ch18+`）
- [ ] `npm run test:gates`（6 套 28 项门禁）、`npm run version:check` 与 `npm test` 全部通过（`0 fail`）
- [ ] 未擅改 `test/gates/*` 断言/白名单，且未通过暴力压扁或混淆源码来凑预算；`Ch1` 全 9 语种打包体积 `< 390,000 B`（W6 棘轮 `<= 389,200 B`）、`pulse-vial-bridge.js` `< 31,000 B`、`style.css` 0 `:has(` 且纯 ASCII
- [ ] **9 语种与文案卫生**：覆盖全部 9 语种（含 `tr`），非 CJK 语种 0 汉字，0 `yue` 独立词典，0 禁用词，所有文本文件 UTF-8 无 BOM + LF
- [ ] **Wave P3 / 300Hz 无回退红线**：无默认档低帧 `steps()`、无默认砍核心毛玻璃/滚轮闪屏、无切窗冻死宿主运行圈、无破 `sticky` 的 `content-visibility: auto`
- [ ] 新测试已归入对应模块域文件（无新增 `v10x-*` / `w*-*` / `issueXX-*` 版本号测试文件）且根目录无新增散落文件
- [ ] 零运行期 npm 依赖、零 `innerHTML`、零明文 API Key、私有 URL、个人本机路径或私密标识
- [ ] 完整保留 `GPL-3.0` 协议、`NOTICE` 与 `THIRD_PARTY_NOTICES.md` 致谢链
