import type { RepoHandlers } from '../commands/types'
import * as flutterRepo from './flutter'
import * as miniprogramRepo from './miniprogram'
import * as reactRepo from './react'
import * as tdesignRepo from './tdesign'
import * as vueRepo from './vue'
import * as vueNextRepo from './vue-next'

export const handlers: RepoHandlers = {
  '/pr-vue': vueRepo.updateIconsAndCreatePr,
  '/pr-vue-next': vueNextRepo.updateIconsAndCreatePr,
  '/pr-react': reactRepo.updateIconsAndCreatePr,
  '/pr-mobile-vue': vueNextRepo.updateIconsAndCreatePr,
  '/pr-mobile-react': reactRepo.updateMobileIconsAndCreatePr,
  '/pr-miniprogram': miniprogramRepo.updateIconsAndCreatePr,
  '/pr-tdesign': tdesignRepo.updateIconsAndCreatePr,
  '/pr-flutter': flutterRepo.updateIconsAndCreatePr,
}
