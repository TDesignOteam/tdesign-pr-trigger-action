import type { TriggerContext } from '../../commands/types'
import type { RepoCommandConfig } from './repo-config'
import { runPrScript } from './pr-workspace'

const SNAPSHOT_TARGET_REG = /^(?:pc|mobile)$/i

function resolveSnapshotScript(script: RepoCommandConfig['snapshotScript'], target: string): string | string[] {
  if (typeof script === 'object' && !Array.isArray(script)) {
    if (target) {
      return script[target.toLowerCase() as 'pc' | 'mobile'] ?? []
    }
    return [script.pc, script.mobile]
      .flat()
      .filter((item): item is string => typeof item === 'string')
  }
  return script ?? 'test:update'
}

export async function updateSnapshotOnPr(context: TriggerContext, config: RepoCommandConfig) {
  const target = (context.args || '').trim()
  if (target && !SNAPSHOT_TARGET_REG.test(target)) {
    throw new Error(`未支持的快照端: ${target}，仅支持 pc / mobile`)
  }
  const progressTarget = target
    ? ` ${target} `
    : ' '
  await runPrScript(context, config, {
    progressComment: `正在运行${progressTarget}快照更新`,
    script: resolveSnapshotScript(config.snapshotScript, target),
    commitMessage: 'chore: update snapshot',
    merge: { submodule: 'theirs', snapshot: 'theirs', snapshotFiles: config.snapshotConflictFiles },
  })
}
