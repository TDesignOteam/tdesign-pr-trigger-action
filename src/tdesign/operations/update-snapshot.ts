import type { TriggerContext } from '../../commands/types'
import type { RepoCommandConfig } from './repo-config'
import { runPrScript } from './pr-workspace'
import { normalizeTarget, resolveTargetScript } from './script-targets'

export async function updateSnapshotOnPr(context: TriggerContext, config: RepoCommandConfig) {
  const target = normalizeTarget(context.args)
  await runPrScript(context, config, {
    progressComment: `正在运行${target
      ? ` ${target} `
      : ' '}快照更新`,
    script: resolveTargetScript(config.snapshotScript, target, 'test:update'),
    commitMessage: 'chore: update snapshot',
    merge: { submodule: 'theirs', snapshot: 'theirs', snapshotFiles: config.snapshotConflictFiles },
  })
}
