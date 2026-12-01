import type { TdesignRepo } from '../../commands/types'

export interface SnapshotScripts {
  pc?: string | string[]
  mobile?: string | string[]
}

export interface RepoCommandConfig {
  targetRepo: TdesignRepo
  commonSubmodule?: string
  commonChangelogSections?: string[]
  apiCssScript?: string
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
  cssvarsScript?: string | string[]
  recursiveScripts?: boolean
}
