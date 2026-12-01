import type { RepoHandlers, TriggerContext } from '../commands/types'
import type { RepoCommandConfig } from './operations/repo-config'
import { createPrCommandHandlers } from './operations/pr-handlers'
import { createCommonUpdatePr } from './operations/update-common'
import { updateCssvarsOnPr } from './operations/update-cssvars'
import { createIconsUpdatePr } from './operations/update-icons'
import { createSiteDepsUpdatePr } from './operations/update-site-deps'

export const repoConfig: RepoCommandConfig = {
  targetRepo: 'tdesign-react',
  commonSubmodule: 'packages/common',
  commonChangelogSections: ['tdesign-react', 'tdesign-mobile-react'],
  iconsPackage: 'tdesign-icons-react',
  iconsPackageJsonFiles: [
    'packages/tdesign-react/package.json',
    'packages/tdesign-react/site/package.json',
    'packages/tdesign-react-aigc/package.json',
    'packages/tdesign-react-aigc/site/package.json',
  ],
  iconsChangelogFile: 'packages/react/CHANGELOG.md',
  iconsChangelogSections: ['tdesign-react', 'tdesign-mobile-react'],
  siteDeps: ['@tdesign/site-components', '@tdesign/theme-generator'],
  cssvarsScript: 'api:css:mobile',
  sitePackageJsonFiles: [
    'packages/tdesign-react/site/package.json',
    'packages/tdesign-react-aigc/site/package.json',
    'packages/tdesign-mobile-react/site/package.json',
  ],
  snapshotScript: ['test:update', 'test:mobile-snap-update'],
  recursiveScripts: false,
}

const mobileRepoConfig: RepoCommandConfig = {
  ...repoConfig,
  apiCssScript: 'api:css:mobile',
  iconsPackageJsonFiles: [
    'packages/tdesign-mobile-react/package.json',
    'packages/tdesign-mobile-react/site/package.json',
  ],
  iconsChangelogSections: ['tdesign-mobile-react'],
  iconsSnapshotScript: 'test:mobile-snap-update',
  updateBranchSuffix: '-mobile',
}

export const updateCommonAndCreatePr = (context: TriggerContext) => createCommonUpdatePr(context, repoConfig)
export const updateMobileCommonAndCreatePr = (context: TriggerContext) => createCommonUpdatePr(context, mobileRepoConfig)
export const updateIconsAndCreatePr = (context: TriggerContext) => createIconsUpdatePr(context, repoConfig)
export const updateSiteDepsAndCreatePr = (context: TriggerContext) => createSiteDepsUpdatePr(context, repoConfig)
export const updateMobileIconsAndCreatePr = (context: TriggerContext) => createIconsUpdatePr(context, mobileRepoConfig)

export const handlers: RepoHandlers = {
  ...createPrCommandHandlers(repoConfig),
  '/update-cssvars': context => updateCssvarsOnPr(context, repoConfig),
}
