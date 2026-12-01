import type { TriggerContext } from '../../commands/types'
import type { RepoCommandConfig } from './repo-config'
import { endGroup, info, startGroup } from '@actions/core'
import { exec } from '@actions/exec'
import { targetRepoProfiles } from '../../commands/definitions'
import { adaptChangelogForRepo, addContributor, buildPrBody, bumpIconsVersion, bumpPackageDeps, changelogSectionToEntries, corepackEnable, getChangelogFromRepo, getPkgLatestVersion, getPrTemplateFromRepo, GitHelper, GithubHelper } from '../../utils'
import { publishUpdatePr, reuseUpdatePr } from './update-pr'

export const CND_ICONFONT_VERSION_REG = /https:\/\/tdesign\.gtimg\.com\/icon\/(\d+\.\d+\.\d+)\/fonts\/index\.css/

export async function getCdnIconfontVersion(): Promise<string> {
  const res = await fetch(`https://raw.githubusercontent.com/Tencent/tdesign-icons/refs/heads/develop/packages/vue/src/iconfont/icon.tsx`)
  const text = await res.text()

  const match = text.match(CND_ICONFONT_VERSION_REG)
  return match?.[1] || ''
}
async function miniprogramUpdateIcons(repo: string, version: string) {
  await exec('node', ['./script/update-icons.mjs', '--version', version], { cwd: `./${repo}` })
  await exec('git', ['status'], { cwd: `./${repo}` })
}

export async function createIconsUpdatePr(context: TriggerContext, config: RepoCommandConfig) {
  const githubHelper = new GithubHelper({
    repo: context.repo,
    owner: context.owner,
    token: context.token,
    dryRun: context.dry_run,
  })
  const prData = await githubHelper.getPrData(context.pr_number)
  if (!prData.merged) {
    info('pr has been merged')
    githubHelper.addComment(context.pr_number, 'PR 还没合并，无法触发')
    return
  }
  const targetRepo = config.targetRepo
  const { owner, packageManager } = targetRepoProfiles[targetRepo]
  const packageName = config.iconsPackage
  if (!packageName) {
    throw new Error(`${targetRepo} 未配置 iconsPackage`)
  }
  startGroup(packageName)
  let latestVersion = ''
  if (packageName === 'cdn-iconfont') {
    latestVersion = await getCdnIconfontVersion()
  }
  else {
    latestVersion = await getPkgLatestVersion(packageName)
  }

  info(`latestVersion: ${latestVersion}`)
  endGroup()

  const branchName = `chore/icon/${packageName}/${latestVersion}${config.updateBranchSuffix ?? ''}`
  const targetRepoHelper = new GithubHelper({
    repo: targetRepo,
    owner,
    token: context.token,
    dryRun: context.dry_run,
  })
  if (await reuseUpdatePr(context, githubHelper, targetRepoHelper, branchName)) {
    return
  }

  // 发布 PR 的描述不再携带日志，改从对应包的 CHANGELOG.md 按版本号提取，填入目标仓库 PR 模板
  let body = ''
  if (config.iconsChangelogFile && (packageName === 'cdn-iconfont' || latestVersion)) {
    // cdn-iconfont 的 font 版本号与 vue 包版本号对不上，直接取 CHANGELOG 最新小节
    const changelogVersion = packageName === 'cdn-iconfont'
      ? undefined
      : latestVersion
    const section = await getChangelogFromRepo(context.owner, context.repo, config.iconsChangelogFile, changelogVersion)
    const attribution = ` @${prData.user.login} ([icons#${context.pr_number}](https://github.com/Tencent/tdesign-icons/pull/${context.pr_number}))`
    const entries = changelogSectionToEntries(section, 'Icon', attribution)
    if (entries.length > 0) {
      const template = await getPrTemplateFromRepo(owner, targetRepo)
      body = buildPrBody(template, entries, config.iconsChangelogSections ?? [targetRepo], Boolean(config.iconsChangelogSections))
    }
  }
  if (!body) {
    const link = `([icons#${context.pr_number}](https://github.com/Tencent/tdesign-icons/pull/${context.pr_number}))`
    body = adaptChangelogForRepo(addContributor(prData.body || '', prData.user.login, link), targetRepo, config.iconsChangelogSections)
  }
  startGroup('body')
  info(`${body}`)
  endGroup()
  const gitHelper = new GitHelper({
    repo: targetRepo,
    owner,
    token: context.token,
    dryRun: context.dry_run,
  })
  await gitHelper.clone()
  await gitHelper.initSubmodule()
  if (packageManager === 'pnpm') {
    await corepackEnable()
  }
  await gitHelper.createBranch(branchName)

  if (config.iconsPackageJsonFiles) {
    await bumpPackageDeps(targetRepo, [packageName], { [packageName]: latestVersion }, config.iconsPackageJsonFiles)
  }
  else {
    await exec(packageManager, ['install'], { cwd: `./${targetRepo}` })
    await bumpIconsVersion(packageManager, targetRepo)
  }
  if (packageName === 'cdn-iconfont') {
    await miniprogramUpdateIcons(targetRepo, latestVersion)
  }
  if (!await gitHelper.isNeedCommit()) {
    githubHelper.addComment(context.pr_number, `> ${context.trigger}\r\n \r\n icons 已是最新版本，无需升级`)
    return true
  }
  const title = `feat(Icon): upgrade ${packageName} to ${latestVersion}`
  await gitHelper.commit(title)

  const updateSnapScripts = config.iconsSnapshotScript ?? (packageName === 'cdn-iconfont'
    ? 'test:snap-update'
    : 'test:update')

  for (const script of [updateSnapScripts].flat()) {
    await exec(packageManager, ['run', script], { cwd: `./${targetRepo}` })
  }

  if (await gitHelper.isNeedCommit()) {
    await gitHelper.commit('chore: update snapshot')
  }

  await publishUpdatePr(context, githubHelper, targetRepoHelper, gitHelper, {
    title,
    branch: branchName,
    body,
    base: 'develop',
  })
}
