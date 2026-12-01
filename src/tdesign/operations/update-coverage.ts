import type { TriggerContext } from '../../commands/types'
import type { RepoCommandConfig } from './repo-config'
import { runPrScript } from './pr-workspace'
import { normalizeTarget, resolveTargetScript } from './script-targets'

export async function updateCoverageOnPr(context: TriggerContext, config: RepoCommandConfig) {
  const target = normalizeTarget(context.args)
  await runPrScript(context, config, {
    progressComment: `正在运行${target
      ? ` ${target} `
      : ' '}coverage badge 更新`,
    script: resolveTargetScript(config.coverageScript, target, 'generate:coverage-badge'),
    commitMessage: 'chore: update coverage badge',
  })
}
