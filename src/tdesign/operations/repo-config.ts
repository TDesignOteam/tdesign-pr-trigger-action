import type { TdesignRepo } from '../../commands/types'

export interface SnapshotScripts {
  web?: string | string[]
  mobile?: string | string[]
  chat?: string | string[]
}

export interface RawCommand {
  command: string
  args: string[]
}

export type ScriptCommand = string | RawCommand

export interface RepoCommandConfig {
  targetRepo: TdesignRepo
  commonSubmodule?: string
  commonChangelogSections?: string[]
  apiCssScript?: ScriptCommand
  iconsPackage?: string
  iconsPackageJsonFiles?: string[]
  iconsVersionFile?: string
  iconsChangelogFile?: string
  iconsChangelogSections?: string[]
  iconsSnapshotScript?: string | string[]
  pubspecPath?: string
  siteDeps?: string[]
  sitePackageJsonFiles?: string[]
  updateBranchSuffix?: string
  snapshotConflictFiles?: string[]
  snapshotScript?: string | string[] | SnapshotScripts
  coverageScript?: string | string[] | SnapshotScripts
  cssvarsScript?: ScriptCommand | ScriptCommand[]
  recursiveScripts?: boolean
}
