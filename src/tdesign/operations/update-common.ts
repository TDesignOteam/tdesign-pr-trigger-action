import type { TriggerContext } from '../../commands/types'
import type { RepoCommandConfig } from './repo-config'
import { info } from '@actions/core'
import { exec } from '@actions/exec'
import { targetRepoProfiles } from '../../commands/definitions'
import { adaptChangelogForRepo, addContributor, corepackEnable, GitHelper, GithubHelper } from '../../utils'
import { checkoutPr } from './pr-workspace'
import { publishUpdatePr, reuseUpdatePr } from './update-pr'

async function commitCommonUpdate(gitHelper: GitHelper, config: RepoCommandConfig) {
  await gitHelper.initSubmodule()
  await gitHelper.updateSubmodule(config.commonSubmodule)
  if (!await gitHelper.isNeedCommit()) {
    return false
  }
  await gitHelper.commit('chore(submodule): update common')
  if (config.apiCssScript) {
    const apiCssScript = config.apiCssScript
    if (typeof apiCssScript === 'string') {
      const { packageManager } = targetRepoProfiles[config.targetRepo]
      if (packageManager === 'pnpm') {
        await corepackEnable()
      }
      await exec(packageManager, ['run', apiCssScript, 'all'], { cwd: `./${config.targetRepo}` })
    }
    else {
      await exec(apiCssScript.command, [...apiCssScript.args, 'all'], { cwd: `./${config.targetRepo}` })
    }
    if (await gitHelper.isNeedCommit()) {
      await gitHelper.printDiff()
      await gitHelper.commit('docs: update css vars')
    }
  }
  return true
}

export async function createCommonUpdatePr(context: TriggerContext, config: RepoCommandConfig) {
  const targetRepo = config.targetRepo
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
  const link = `([common#${context.pr_number}](https://github.com/Tencent/tdesign-common/pull/${context.pr_number}))`
  let body = addContributor(prData.body || '', prData.user.login, link)
  const { owner } = targetRepoProfiles[targetRepo]
  body = adaptChangelogForRepo(body, targetRepo, config.commonChangelogSections)

  const branchName = `chore/submodule/common-pr-${context.pr_number}`
  const targetRepoHelper = new GithubHelper({
    repo: targetRepo,
    owner,
    token: context.token,
    dryRun: context.dry_run,
  })
  if (await reuseUpdatePr(context, githubHelper, targetRepoHelper, branchName)) {
    return
  }

  const gitHelper = new GitHelper({
    repo: targetRepo,
    owner,
    token: context.token,
    dryRun: context.dry_run,
  })

  const baseBranch = await gitHelper.clone()
  await gitHelper.createBranch(branchName)
  const title = `chore(submodule): update common`
  if (!await commitCommonUpdate(gitHelper, config)) {
    info('nothing to commit')
    githubHelper.addComment(context.pr_number, `> ${context.trigger}\r\n \r\n common 子模块已是最新，无需更新`)
    return true// nothing to commit
  }
  await publishUpdatePr(context, githubHelper, targetRepoHelper, gitHelper, {
    title,
    branch: branchName,
    body,
    base: baseBranch,
  })
}

export async function updateCommonOnPr(context: TriggerContext, config: RepoCommandConfig) {
  const workspace = await checkoutPr(context)
  if (!workspace) {
    return
  }
  const commonPrNumber = Number(context.args) || 0
  const submodulePath = config.commonSubmodule || (await workspace.gitHelper.getSubmodulePaths())[0]
  if (commonPrNumber && submodulePath) {
    info(`common pr number: ${commonPrNumber}`)
    await workspace.gitHelper.checkoutSubmodulePr(submodulePath, commonPrNumber)
  }
  else {
    await workspace.gitHelper.updateSubmodule(config.commonSubmodule)
  }
  if (await workspace.gitHelper.isNeedCommit()) {
    await workspace.gitHelper.commitAll(commonPrNumber
      ? `chore: update common to PR ${commonPrNumber}`
      : 'chore: update common')
  }
  await workspace.gitHelper.mergeWithStrategy('origin/develop', { submodule: 'ours' })
  await workspace.gitHelper.pushToRepo(workspace.headRepo, workspace.headBranch)
}
