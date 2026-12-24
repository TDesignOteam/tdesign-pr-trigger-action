import type { RepoHandlers, TriggerContext } from '../commands/types'
import type { RepoCommandConfig } from './operations/repo-config'
import { createPrCommandHandlers } from './operations/pr-handlers'
import { createCommonUpdatePr } from './operations/update-common'
import { updateCssvarsOnPr } from './operations/update-cssvars'
import { createIconsUpdatePr } from './operations/update-icons'
import { createSiteDepsUpdatePr } from './operations/update-site-deps'

export const repoConfig: RepoCommandConfig = {
  targetRepo: 'tdesign-vue-next',
  commonSubmodule: 'packages/common',
  commonChangelogSections: ['tdesign-vue-next'],
  iconsPackage: 'tdesign-icons-vue-next',
  iconsChangelogFile: 'packages/vue-next/CHANGELOG.md',
  iconsChangelogSections: ['tdesign-vue-next', 'tdesign-mobile-vue'],
  iconsSnapshotScript: ['test:vue:update', 'test:mobile:update'],
  siteDeps: ['@tdesign/site-components', '@tdesign/theme-generator'],
  cssvarsScript: {
    command: 'node',
    args: ['packages/common/scripts/generate-css-vars.mjs', 'Mobile(Vue)'],
  },
  coverageScript: {
    web: 'generate:coverage-badge',
    mobile: 'generate:coverage-badge:mobile',
  },
  snapshotScript: {
    web: 'test:web:update',
    mobile: 'test:mobile:update',
  },
}

const mobileRepoConfig: RepoCommandConfig = {
  ...repoConfig,
  commonChangelogSections: ['tdesign-mobile-vue'],
  apiCssScript: {
    command: 'node',
    args: ['packages/common/scripts/generate-css-vars.mjs', 'Mobile(Vue)'],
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
