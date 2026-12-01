import type { RepoCommandConfig } from './repo-config'

export const TARGET_REG = /^(?:pc|mobile)$/i

export function normalizeTarget(args?: string) {
  const target = (args || '').trim()
  if (target && !TARGET_REG.test(target)) {
    throw new Error(`未支持的端别: ${target}，仅支持 pc / mobile`)
  }
  return target
}

export function resolveTargetScript(script: RepoCommandConfig['snapshotScript'] | RepoCommandConfig['coverageScript'], target: string, fallback: string): string | string[] {
  if (typeof script === 'object' && !Array.isArray(script)) {
    if (target) {
      return script[target.toLowerCase() as 'pc' | 'mobile'] ?? []
    }
    return [script.pc, script.mobile]
      .flat()
      .filter((item): item is string => typeof item === 'string')
  }
  return script ?? fallback
}
