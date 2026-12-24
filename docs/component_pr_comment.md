# 组件库 PR 评论指令

## 背景

维护组件库时，经常会遇到 PR 需要更新 common 子仓，更新快照，处理 common 子仓冲突 ，处理快照冲突。此时就要在 PR 留言通知贡献者处理问题，还可能需要跟 PR 贡献者进行 N 轮评论沟通才能处理好问题。

简化处理这一系列反复繁琐的事情，通过在 PR 评论关键词触发 CI 进行自动化处理诞生了

## 评论指令

### /update-common

更新 PR common 子仓库的 `commit id` 到 最新

#### 自动运行了哪些

1. 更新 `common` 子仓 `commit id`
2. 合并 `develop` 分支
3. 检查 `common`子仓是否有冲突，如果有使用 `PR` 分支 `commit id` 指向
4. 提交变更，推送到 PR

### /update-snapshot [web|mobile|chat]

在尚未合并的 PR 下评论，合并 develop 并更新测试快照，变更提交到当前 PR 分支。`web` / `mobile` 参数仅 tdesign-react / tdesign-vue-next 支持，`chat` 参数仅 tdesign-react 支持：评论 `/update-snapshot web`、`/update-snapshot mobile` 或 `/update-snapshot chat` 只更新对应端，不带参数时所有端都更新；其他仓库忽略参数

#### 自动运行了哪些

1. 合并 `develop `分支
2. 检查 `common` 子仓是否有冲突，如果有使用 PR 分支 `commit id` 指向
3. 检查快照文件 `csr.test.js.snap` 是否有冲突，如果有使用 `develop` 分支 `csr.test.js.snap`
4. 检查快照文件 `ssr.test.js.snap` 是否有冲突，如果有使用 `develop` 分支 `ssr.test.js.snap`
5. 运行快照更新 `test:update`
6. 提交变更，推送到 PR

### /update-coverage [web|mobile]

在尚未合并的 PR 下评论，合并 develop 并更新覆盖率统计，变更提交到当前 PR 分支。`web` / `mobile` 参数仅 tdesign-react / tdesign-vue-next 支持：评论 `/update-coverage web` 或 `/update-coverage mobile` 只更新对应端，不带参数时两端都更新；其他仓库忽略参数

#### 自动运行了哪些

1. 检出当前 PR 分支，初始化 common 子仓
2. 安装依赖，运行覆盖率脚本（默认 `generate:coverage-badge`）
3. 有变更时提交 `chore: update coverage badge`，推送到当前 PR

### /update-cssvars

支持 `tdesign-vue-next`、`tdesign-react` 和 `tdesign-miniprogram`，在尚未合并的 PR 下评论以更新 CSS 变量文档。

#### 自动运行了哪些

1. 检出当前 PR 分支，初始化 common 子仓
2. 安装依赖：tdesign-vue-next 在仓库根目录运行 `node packages/common/scripts/generate-css-vars.mjs 'Mobile(Vue)' all`，tdesign-react 运行 `node packages/common/scripts/generate-css-vars.mjs 'Mobile(React)' all`（移动端文档）；小程序运行 `node packages/common/scripts/generate-css-vars.mjs Miniprogram all` 和 `node packages/common/scripts/generate-css-vars.mjs Uniapp all`，同时更新小程序与 UniApp 文档
3. 有变更时提交 `docs: update css vars`，推送到当前 PR

## 使用小技巧

指令太长不想记和手打怎么办

偷懒小技巧在这里[传送门](./github_comment.md)

## 白名单

需要github id 在[白名单](https://github.com/Tencent/tdesign/blob/main/.github/.pr-comment-ci-whitelist)才可以使用。
