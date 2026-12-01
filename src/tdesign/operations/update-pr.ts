import type { TriggerContext } from '../../commands/types'
import type { GitHelper, GithubHelper } from '../../utils'

export async function reuseUpdatePr(context: TriggerContext, source: GithubHelper, target: GithubHelper, branch: string) {
  if (context.dry_run) {
    return false
  }
  const existingPr = await target.findOpenPrByHead(branch)
  if (!existingPr) {
    return false
  }
  await source.addComment(context.pr_number, `> ${context.trigger}\r\n \r\n 已有更新 PR，请查看 ${existingPr.html_url}`)
  return true
}

export async function publishUpdatePr(
  context: TriggerContext,
  source: GithubHelper,
  target: GithubHelper,
  git: GitHelper,
  { title, branch, body, base }: { title: string, branch: string, body: string, base: string },
) {
  let url: string | undefined
  try {
    await git.push(branch)
    url = (await target.createPR(title, branch, body, base))?.html_url
  }
  catch (error) {
    if (!await reuseUpdatePr(context, source, target, branch)) {
      throw error
    }
  }
  if (url) {
    await source.addComment(context.pr_number, `> ${context.trigger}\r\n \r\n 创建 PR 成功，请查看 ${url}`)
  }
}
