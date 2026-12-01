import { endGroup, info, startGroup } from '@actions/core'
import { getOctokit } from '@actions/github'

export interface GithubContext {
  owner: string
  repo: string
  token: string
  dryRun: boolean
}
export class GithubHelper {
  private octokit: ReturnType<typeof getOctokit>
  private context: GithubContext
  private dryRun: boolean

  constructor(context: GithubContext) {
    this.context = context
    this.dryRun = context.dryRun
    this.octokit = getOctokit(context.token)
  }

  async getPrData(pr_number: number) {
    const { data } = await this.octokit.rest.pulls.get({
      owner: this.context.owner,
      repo: this.context.repo,
      pull_number: pr_number,
    })
    return data
  }

  async findOpenPrByHead(branch: string) {
    const { data } = await this.octokit.rest.pulls.list({
      owner: this.context.owner,
      repo: this.context.repo,
      state: 'open',
      head: `${this.context.owner}:${branch}`,
    })
    return data[0]
  }

  async createPR(title: string, head: string, body: string, base?: string) {
    if (this.dryRun) {
      startGroup('dry-run模式, 不运行createPR')
      info(`title: ${title}`)
      info(`head: ${head}`)
      info(`base: ${base}`)
      info(`body: ${body}`)
      endGroup()
      return
    }
    const { data } = await this.octokit.rest.pulls.create({
      owner: this.context.owner,
      repo: this.context.repo,
      title,
      head,
      base: base || 'develop',
      body,
    })
    return data
  }

  async addComment(pr_number: number, body: string) {
    if (this.dryRun) {
      startGroup('dry-run模式, 不运行addComment')
      info(`pr_number: ${pr_number}`)
      info(`body: ${body}`)
      endGroup()
      return
    }
    const { data } = await this.octokit.rest.issues.createComment({
      owner: this.context.owner,
      repo: this.context.repo,
      issue_number: pr_number,
      body,
    })
    return data
  }

  async updateComment(comment_id: number, body: string) {
    if (this.dryRun) {
      startGroup('dry-run模式, 不运行updateComment')
      info(`comment_id: ${comment_id}`)
      info(`body: ${body}`)
      endGroup()
      return
    }
    const { data } = await this.octokit.rest.issues.updateComment({
      owner: this.context.owner,
      repo: this.context.repo,
      comment_id,
      body,
    })
    return data
  }

  async addLabels(pr_number: number, labels: string[]) {
    if (this.dryRun) {
      startGroup('dry-run模式, 不运行addLabels')
      info(`pr_number: ${pr_number}`)
      info(`labels: ${labels.join(', ')}`)
      endGroup()
      return
    }
    const { data } = await this.octokit.rest.issues.addLabels({
      owner: this.context.owner,
      repo: this.context.repo,
      issue_number: pr_number,
      labels,
    })
    return data
  }

  async addReaction(commentId: number, content: '+1' | '-1' | 'confused' | 'eyes' | 'heart' | 'hooray' | 'laugh' | 'rocket') {
    if (this.dryRun) {
      startGroup('dry-run模式, 不运行addReaction')
      info(`comment_id: ${commentId}`)
      info(`content: ${content}`)
      endGroup()
      return
    }
    const { data } = await this.octokit.rest.reactions.createForIssueComment({
      owner: this.context.owner,
      repo: this.context.repo,
      comment_id: commentId,
      content,
    })
    return data
  }
}
