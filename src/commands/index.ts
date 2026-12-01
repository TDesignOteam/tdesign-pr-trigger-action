import { handlers as commonRepoHandlers } from '../tdesign/common'
import { handlers as iconsRepoHandlers } from '../tdesign/icons'
import { handlers as miniprogramRepoHandlers } from '../tdesign/miniprogram'
import { handlers as reactRepoHandlers } from '../tdesign/react'
import { handlers as tdesignRepoHandlers } from '../tdesign/tdesign'
import { handlers as vueRepoHandlers } from '../tdesign/vue'
import { handlers as vueNextRepoHandlers } from '../tdesign/vue-next'
import useTrigger, { registerRepoHandlers } from './registry'

registerRepoHandlers('tdesign', tdesignRepoHandlers)
registerRepoHandlers('tdesign-common', commonRepoHandlers)
registerRepoHandlers('tdesign-icons', iconsRepoHandlers)
registerRepoHandlers('tdesign-vue', vueRepoHandlers)
registerRepoHandlers('tdesign-vue-next', vueNextRepoHandlers)
registerRepoHandlers('tdesign-react', reactRepoHandlers)
registerRepoHandlers('tdesign-miniprogram', miniprogramRepoHandlers)

export default useTrigger
