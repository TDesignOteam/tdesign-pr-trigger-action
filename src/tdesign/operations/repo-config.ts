import type { TdesignRepo } from '../../commands/types'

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
  snapshotScript?: string | string[]
  coverageScript?: string | string[]
  cssvarsScript?: string | string[]
  recursiveScripts?: boolean
}
