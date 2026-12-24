# tdesign-pr-trigger-action

通过评论 触发 CI 自动化, [使用小技巧](./docs/github_comment.md)

## 使用示例

前提：仓库已接入本 Action 的评论触发 workflow，且评论者在 [评论触发白名单](./.comment-trigger-whitelist) 中。

例如，需要将新发布的 icons 同步到 Vue Next 组件库：

1. 等待 `Tencent/tdesign-icons` 的发布 PR 合并，并确认 npm 包已发布。
2. 在该发布 PR 下评论：

```text
/pr-vue-next
```

3. Action 会在 `Tencent/tdesign-vue-next` 中升级 icons 依赖、更新快照并创建 PR，然后在源 PR 下回复新 PR 链接。

如果只是更新某个组件库 PR 的测试快照，则在**该组件库尚未合并的 PR** 下评论：

```text
/update-snapshot
```

Action 会合并该仓库的 `develop` 分支、重新生成快照，并将变更提交到当前 PR 分支，无需新建 PR。按端拆分的 monorepo 仓库（tdesign-react / tdesign-vue-next）可加参数只更新一端：`/update-snapshot web` 或 `/update-snapshot mobile`；tdesign-react 还支持 `/update-snapshot chat`。

PR 指令执行时 Action 会先回复一条 ⏳ 进行中评论（附 CI 运行链接），执行完成后自动改为 ✅ 完成，失败时改为 ❌ 并附错误信息。

## tdesign (主仓)

- [x] /pr-vue
- [x] /pr-vue-next
- [x] /pr-react
- [x] /pr-miniprogram

主仓 PR 合并后评论，到对应组件仓库新建 PR 升级 `@tdesign/site-components` / `@tdesign/theme-generator` 站点依赖。`/pr-vue-next` / `/pr-react` 的依赖更新覆盖同仓库桌面端、AIGC 与移动端站点。

## tdesign-icons

- [x] /pr-vue
- [x] /pr-vue-next
- [x] /pr-react
- [x] /pr-miniprogram
- [x] /pr-tdesign
- [x] /pr-flutter

icons 发布 PR 合并后评论，到对应仓库新建 PR 升级 icons 依赖（路径均相对 tdesign-icons 仓库）：

| 指令 | 目标仓库 | 依赖 | 版本号来源 | 日志来源 (CHANGELOG.md) |
| --- | --- | --- | --- | --- |
| /pr-vue | tdesign-vue | tdesign-icons-vue | npm registry | packages/vue |
| /pr-vue-next | tdesign-vue-next | tdesign-icons-vue-next | npm registry | packages/vue-next |
| /pr-react | tdesign-react | tdesign-icons-react | npm registry | packages/react |
| /pr-miniprogram | tdesign-miniprogram | cdn-iconfont | CDN iconfont 版本号 | packages/vue 最新小节 |
| /pr-tdesign | tdesign (主站点) | tdesign-icons-view | packages/view/package.json | packages/view |
| /pr-flutter | tdesign-flutter | tdesign_flutter_icons | packages/flutter/pubspec.yaml | packages/flutter |

- 指令只在发布 PR 合并后评论，develop 分支即本次发布内容：日志均从 develop 分支的 CHANGELOG.md 读取，/pr-tdesign 与 /pr-flutter 的版本号也从 develop 分支读取，不依赖 npm/pub 发布时序
- 发布 PR 描述不再携带日志，按版本号从对应包的 CHANGELOG.md 提取小节（cdn-iconfont 的 font 版本号与包版本对不上，取最新小节）
- PR body 使用目标仓库的 PR 模板，日志条目填入「📝 更新日志」，格式如 `- feat(Icon): 描述 @贡献者 ([icons#123](链接))`；已带署名的条目仅将链接标注为 `icons#N`，不重复追加
- 分组仓库（tdesign-react / tdesign-vue-next / tdesign-miniprogram）填入对应仓库小节，小程序同时填入 `tdesign-miniprogram` 与 `@tdesign/uniapp` 两个小节
- Icons 的 `/pr-react` 同时写入 `tdesign-react` 和 `tdesign-mobile-react` 小节；`/pr-vue-next` 更新共享 pnpm catalog、刷新两端快照，并写入 `tdesign-vue-next` 和 `tdesign-mobile-vue` 小节

## tdesign-common

- [x] /pr-vue
- [x] /pr-vue-next
- [x] /pr-react
- [x] /pr-mobile-vue
- [x] /pr-mobile-react
- [x] /pr-miniprogram
- [ ] /pr-flutter

`/pr-react` 和 `/pr-mobile-react` 指向同一个 tdesign-react 更新 PR，只更新 `packages/common`。未分包的 Common 日志只写入指令对应端的包小节：`/pr-react` 写 `tdesign-react`，`/pr-mobile-react` 写 `tdesign-mobile-react`。
`/pr-vue-next` 和 `/pr-mobile-vue` 在 tdesign-vue-next 仓库共用同一流程，未分包的 Common 日志同样只写入指令对应端：`/pr-vue-next` 写 `tdesign-vue-next` 小节，`/pr-mobile-vue` 写 `tdesign-mobile-vue` 小节。
移动端指令 `/pr-mobile-vue` 更新 Common 后额外运行 `node packages/common/scripts/generate-css-vars.mjs 'Mobile(Vue)' all`，`/pr-mobile-react` 额外运行 `node packages/common/scripts/generate-css-vars.mjs 'Mobile(React)' all`，刷新移动端 CSS 变量文档；桌面指令不运行。组件 PR 下也可用 `/update-cssvars` 单独更新。

## 组件仓库 (tdesign-vue / tdesign-vue-next / tdesign-react / tdesign-miniprogram)

- [x] /update-common [pr_number]: 在尚未合并的 PR 下评论，更新 common 子模块到最新，带编号时指向对应 common PR 的 head，合并 develop 后变更提交到当前 PR 分支
- [x] /update-snapshot [web|mobile|chat]: 在尚未合并的 PR 下评论，合并 develop 并更新测试快照，变更提交到当前 PR 分支。`web` / `mobile` 参数仅 tdesign-react / tdesign-vue-next 支持，`chat` 参数仅 tdesign-react 支持：评论 `/update-snapshot web`、`/update-snapshot mobile` 或 `/update-snapshot chat` 只更新对应端，不带参数时所有端都更新；其他仓库忽略参数
- [x] /update-coverage [web|mobile]: 在尚未合并的 PR 下评论，合并 develop 并更新覆盖率统计，变更提交到当前 PR 分支。`web` / `mobile` 参数仅 tdesign-react / tdesign-vue-next 支持：评论 `/update-coverage web` 或 `/update-coverage mobile` 只更新对应端，不带参数时两端都更新；其他仓库忽略参数
- [x] /update-site: 合并 develop 到 main，触发官网更新（仅限上述组件仓库）

## CSS 变量文档 (tdesign-vue-next / tdesign-react / tdesign-miniprogram)

- [x] /update-cssvars: 在尚未合并的 PR 下评论，更新 CSS 变量文档，并将变更提交到当前 PR 分支。tdesign-vue-next 运行 `node packages/common/scripts/generate-css-vars.mjs 'Mobile(Vue)' all`，tdesign-react 运行 `node packages/common/scripts/generate-css-vars.mjs 'Mobile(React)' all`（移动端文档）；小程序运行 `node packages/common/scripts/generate-css-vars.mjs Miniprogram all` 和 `node packages/common/scripts/generate-css-vars.mjs Uniapp all`，同时更新小程序与 UniApp 文档
