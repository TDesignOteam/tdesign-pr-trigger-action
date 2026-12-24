import type { RepoCommandConfig } from './repo-config'

const TARGETS = ['web', 'mobile', 'chat'] as const
type Target = (typeof TARGETS)[number]

export const TARGET_REG = /^(?:web|mobile|chat)$/i

export function normalizeTarget(args?: string) {
  const target = (args || '').trim()
  if (target && !TARGET_REG.test(target)) {
    throw new Error(`未支持的端别: ${target}，仅支持 ${TARGETS.join(' / ')}`)
  }
  return target
}

export function resolveTargetScript(script: RepoCommandConfig['snapshotScript'] | RepoCommandConfig['coverageScript'], target: string, fallback: string): string | string[] {
  if (typeof script === 'object' && !Array.isArray(script)) {
    if (target) {
      const key = target.toLowerCase() as Target
      if (script[key] === undefined) {
        const supported = TARGETS.filter(item => script[item] !== undefined).join(' / ')
        throw new Error(`未支持的端别: ${target}，当前仓库仅支持 ${supported}`)
      }
      return script[key] ?? []
    }
    return [script.web, script.mobile, script.chat]
      .flat()
      .filter((item): item is string => typeof item === 'string')
  }
  return script ?? fallback
}
