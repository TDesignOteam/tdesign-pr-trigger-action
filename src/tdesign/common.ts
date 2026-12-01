import type { RepoHandlers } from '../commands/types'
import * as miniprogramRepo from './miniprogram'
import * as reactRepo from './react'
import * as vueRepo from './vue'
import * as vueNextRepo from './vue-next'

export const handlers: RepoHandlers = {
  '/pr-vue': vueRepo.updateCommonAndCreatePr,
  '/pr-vue-next': vueNextRepo.updateCommonAndCreatePr,
  '/pr-react': reactRepo.updateCommonAndCreatePr,
  '/pr-mobile-vue': vueNextRepo.updateMobileCommonAndCreatePr,
  '/pr-mobile-react': reactRepo.updateMobileCommonAndCreatePr,
  '/pr-miniprogram': miniprogramRepo.updateCommonAndCreatePr,
}
