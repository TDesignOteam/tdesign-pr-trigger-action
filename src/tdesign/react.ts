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
  commonChangelogSections: ['tdesign-react'],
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
  cssvarsScript: {
    command: 'node',
    args: ['packages/common/scripts/generate-css-vars.mjs', 'Mobile(React)'],
  },
  sitePackageJsonFiles: [
    'packages/tdesign-react/site/package.json',
    'packages/tdesign-react-aigc/site/package.json',
    'packages/tdesign-mobile-react/site/package.json',
  ],
  snapshotScript: {
    web: 'test:web:update',
    chat: 'test:chat:update',
    mobile: 'test:mobile:update',
  },
  coverageScript: {
    web: 'generate:coverage-badge',
    mobile: 'generate:coverage-badge:mobile',
  },
  recursiveScripts: false,
}

const mobileRepoConfig: RepoCommandConfig = {
  ...repoConfig,
  commonChangelogSections: ['tdesign-mobile-react'],
  apiCssScript: {
    command: 'node',
    args: ['packages/common/scripts/generate-css-vars.mjs', 'Mobile(React)'],
  },
}

export const updateCommonAndCreatePr = (context: TriggerContext) => createCommonUpdatePr(context, repoConfig)
export const updateMobileCommonAndCreatePr = (context: TriggerContext) => createCommonUpdatePr(context, mobileRepoConfig)
export const updateIconsAndCreatePr = (context: TriggerContext) => createIconsUpdatePr(context, repoConfig)
export const updateSiteDepsAndCreatePr = (context: TriggerContext) => createSiteDepsUpdatePr(context, repoConfig)

export const handlers: RepoHandlers = {
  ...createPrCommandHandlers(repoConfig),
  '/update-cssvars': context => updateCssvarsOnPr(context, repoConfig),
}
