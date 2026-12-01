import type { TriggerContext } from '../../src/commands/types'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import useTrigger from '../../src/commands'
import { prCommands } from '../../src/commands/definitions'

const mocks = vi.hoisted(() => ({
  exec: vi.fn(),
  getPrData: vi.fn(),
  githubConstructor: vi.fn(),
  gitConstructor: vi.fn(),
  createBranch: vi.fn(),
  updateSubmodule: vi.fn(),
  isNeedCommit: vi.fn(),
  commit: vi.fn(),
  createPR: vi.fn(),
  findOpenPrByHead: vi.fn(),
  addComment: vi.fn(),
  bumpIconsVersion: vi.fn(),
  bumpPackageDeps: vi.fn(),
  bumpSiteDeps: vi.fn(),
  corepackEnable: vi.fn(),
  getChangelogFromRepo: vi.fn(),
  getPrTemplateFromRepo: vi.fn(),
}))

vi.mock('@actions/exec', async importOriginal => ({
  ...await importOriginal<typeof import('@actions/exec')>(),
  exec: mocks.exec,
}))

vi.mock('../../src/utils', async importOriginal => ({
  ...await importOriginal<typeof import('../../src/utils')>(),
  GitHelper: class {
    constructor(context: unknown) {
      mocks.gitConstructor(context)
    }

    clone = async () => 'develop'
    initSubmodule = async () => {}
    createBranch = mocks.createBranch
    updateSubmodule = mocks.updateSubmodule
    isNeedCommit = mocks.isNeedCommit
    commit = mocks.commit
    printDiff = async () => {}
    push = async () => {}
  },
  GithubHelper: class {
    constructor(context: unknown) {
      mocks.githubConstructor(context)
    }

    getPrData = mocks.getPrData
    createPR = mocks.createPR
    findOpenPrByHead = mocks.findOpenPrByHead
    addComment = mocks.addComment
  },
  getPkgLatestVersion: async () => '0.6.13',
  getChangelogFromRepo: mocks.getChangelogFromRepo,
  getPrTemplateFromRepo: mocks.getPrTemplateFromRepo,
  bumpIconsVersion: mocks.bumpIconsVersion,
  bumpPackageDeps: mocks.bumpPackageDeps,
  bumpSiteDeps: mocks.bumpSiteDeps,
  corepackEnable: mocks.corepackEnable,
}))

function context(repo: string, trigger: TriggerContext['trigger'], dry_run = true): TriggerContext {
  return {
    repo,
    trigger,
    dry_run,
    owner: 'Tencent',
    pr_number: 42,
    token: 'test-token',
  }
}

const target = {
  repo: 'tdesign-react',
  owner: 'Tencent',
  token: 'test-token',
  dryRun: true,
}
const reactDir = { cwd: './tdesign-react' }
const mobileDir = 'packages/tdesign-mobile-react'

beforeEach(() => {
  vi.resetAllMocks()
  mocks.getPrData.mockResolvedValue({
    merged: true,
    user: { login: 'contributor' },
  })
  mocks.getChangelogFromRepo.mockResolvedValue('')
  mocks.isNeedCommit.mockResolvedValue(true)
})

describe('tdesign-react monorepo triggers', () => {
  it.each(['/pr-react', '/pr-mobile-react'] as const)('updates the shared Common submodule via %s', async (trigger) => {
    expect(prCommands[trigger].targetRepo).toBe('tdesign-react')
    mocks.getPrData.mockResolvedValue({
      merged: true,
      user: { login: 'contributor' },
      body: '### 📝 更新日志\n\n- fix(Button): 修复共享样式\n\n### ☑️ 请求合并前的自查清单',
    })

    await useTrigger(context('tdesign-common', trigger))

    expect(mocks.gitConstructor).toHaveBeenCalledWith(target)
    expect(mocks.githubConstructor).toHaveBeenCalledWith(target)
    expect(mocks.createBranch).toHaveBeenCalledWith('chore/submodule/common-pr-42')
    expect(mocks.updateSubmodule).toHaveBeenCalledWith('packages/common')
    if (trigger === '/pr-mobile-react') {
      expect(mocks.corepackEnable).toHaveBeenCalled()
      expect(mocks.exec).toHaveBeenCalledWith('pnpm', ['run', 'api:css:mobile', 'all'], reactDir)
      expect(mocks.commit.mock.calls).toEqual([
        ['chore(submodule): update common'],
        ['docs: update css vars'],
      ])
    }
    else {
      expect(mocks.exec).not.toHaveBeenCalled()
      expect(mocks.commit.mock.calls).toEqual([
        ['chore(submodule): update common'],
      ])
    }
    const [,, body] = mocks.createPR.mock.calls[0]
    const entry = '- fix(Button): 修复共享样式 @contributor ([common#42](https://github.com/Tencent/tdesign-common/pull/42))'
    expect(body).toBe(`### 📝 更新日志\n\n#### tdesign-react\n\n${entry}\n\n#### tdesign-mobile-react\n\n${entry}\n\n### ☑️ 请求合并前的自查清单`)
  })

  it('links the existing Common PR when the other React command already opened it', async () => {
    const url = 'https://github.com/Tencent/tdesign-react/pull/123'
    mocks.findOpenPrByHead.mockResolvedValue({ html_url: url })

    await useTrigger(context('tdesign-common', '/pr-mobile-react', false))

    expect(mocks.findOpenPrByHead).toHaveBeenCalledWith('chore/submodule/common-pr-42')
    expect(mocks.gitConstructor).not.toHaveBeenCalled()
    expect(mocks.addComment).toHaveBeenCalledWith(42, expect.stringContaining(url))
  })

  it('scopes mobile Icons manifests, snapshots, and the PR changelog', async () => {
    mocks.getChangelogFromRepo.mockResolvedValue('## 🌈 0.6.13\n### 🚀 Features\n- Add icon')
    mocks.getPrTemplateFromRepo.mockResolvedValue('### 📝 更新日志\r\n\r\n#### tdesign-react\r\n\r\n#### tdesign-mobile-react\r\n')

    await useTrigger(context('tdesign-icons', '/pr-mobile-react'))

    expect(mocks.gitConstructor).toHaveBeenCalledWith(target)
    expect(mocks.bumpPackageDeps).toHaveBeenCalledWith('tdesign-react', ['tdesign-icons-react'], { 'tdesign-icons-react': '0.6.13' }, [
      `${mobileDir}/package.json`,
      `${mobileDir}/site/package.json`,
    ])
    expect(mocks.exec).toHaveBeenCalledWith('pnpm', ['run', 'test:mobile-snap-update'], reactDir)
    expect(mocks.createPR).toHaveBeenCalledWith(
      expect.any(String),
      'chore/icon/tdesign-icons-react/0.6.13-mobile',
      expect.stringContaining('#### tdesign-mobile-react\r\n\r\n- feat(Icon): Add icon'),
      'develop',
    )
  })

  it('keeps mobile Icons release notes under the package heading when the template lacks it', async () => {
    mocks.getChangelogFromRepo.mockResolvedValue('## 🌈 0.6.13\n### 🚀 Features\n- Add icon')
    mocks.getPrTemplateFromRepo.mockResolvedValue('### 📝 更新日志\n\n#### tdesign-react\n\n### ☑️ 请求合并前的自查清单')

    await useTrigger(context('tdesign-icons', '/pr-mobile-react'))

    const [,, body] = mocks.createPR.mock.calls[0]
    const entry = '- feat(Icon): Add icon @contributor ([icons#42](https://github.com/Tencent/tdesign-icons/pull/42))'
    expect(body).toBe(`### 📝 更新日志\r\n\r\n#### tdesign-react\r\n\r\n#### tdesign-mobile-react\r\n\r\n${entry}\r\n\r\n### ☑️ 请求合并前的自查清单`)
  })

  it('keeps desktop and AIGC Icons manifests scoped while writing both package changelogs', async () => {
    mocks.getChangelogFromRepo.mockResolvedValue('## 🌈 0.6.13\n### 🚀 Features\n- Add icon')
    mocks.getPrTemplateFromRepo.mockResolvedValue('### 📝 更新日志\r\n\r\n#### tdesign-react\r\n\r\n#### @tdesign-react/chat\r\n\r\n#### tdesign-mobile-react\r\n')

    await useTrigger(context('tdesign-icons', '/pr-react'))

    expect(mocks.bumpPackageDeps).toHaveBeenCalledWith('tdesign-react', ['tdesign-icons-react'], { 'tdesign-icons-react': '0.6.13' }, [
      'packages/tdesign-react/package.json',
      'packages/tdesign-react/site/package.json',
      'packages/tdesign-react-aigc/package.json',
      'packages/tdesign-react-aigc/site/package.json',
    ])
    expect(mocks.createBranch).toHaveBeenCalledWith('chore/icon/tdesign-icons-react/0.6.13')
    const [,, body] = mocks.createPR.mock.calls[0]
    const entry = '- feat(Icon): Add icon @contributor ([icons#42](https://github.com/Tencent/tdesign-icons/pull/42))'
    expect(body).toBe(`### 📝 更新日志\r\n\r\n#### tdesign-react\r\n\r\n${entry}\r\n\r\n#### @tdesign-react/chat\r\n\r\n#### tdesign-mobile-react\r\n\r\n${entry}\r\n`)
  })

  it('writes both package changelogs from the Icons PR body when no release entries are found', async () => {
    mocks.getPrData.mockResolvedValue({
      merged: true,
      user: { login: 'contributor' },
      body: '### 📝 更新日志\n\n- feat(Icon): Add icon\n',
    })

    await useTrigger(context('tdesign-icons', '/pr-react'))

    const [,, body] = mocks.createPR.mock.calls[0]
    const entry = '- feat(Icon): Add icon @contributor ([icons#42](https://github.com/Tencent/tdesign-icons/pull/42))'
    expect(body).toBe(`### 📝 更新日志\n\n#### tdesign-react\n\n${entry}\n\n#### tdesign-mobile-react\n\n${entry}\n`)
  })

  it('covers the desktop, AIGC, and mobile site manifests in one update', async () => {
    await useTrigger(context('tdesign', '/pr-react'))

    expect(mocks.gitConstructor).toHaveBeenCalledWith(target)
    expect(mocks.bumpSiteDeps).toHaveBeenCalledWith('pnpm', 'tdesign-react', ['@tdesign/site-components', '@tdesign/theme-generator'], [
      'packages/tdesign-react/site/package.json',
      'packages/tdesign-react-aigc/site/package.json',
      `${mobileDir}/site/package.json`,
    ])
    expect(mocks.createBranch).toHaveBeenCalledWith('chore/site-deps/pr-42')
  })

  it('reuses the same site deps PR for the mobile alias', async () => {
    const url = 'https://github.com/Tencent/tdesign-react/pull/456'
    mocks.findOpenPrByHead.mockResolvedValue({ html_url: url })

    await useTrigger(context('tdesign', '/pr-mobile-react', false))

    expect(mocks.findOpenPrByHead).toHaveBeenCalledWith('chore/site-deps/pr-42')
    expect(mocks.gitConstructor).not.toHaveBeenCalled()
    expect(mocks.addComment).toHaveBeenCalledWith(42, expect.stringContaining(url))
  })
})

describe('tdesign-vue-next monorepo triggers', () => {
  const vueTarget = { ...target, repo: 'tdesign-vue-next' }
  const vueDir = { cwd: './tdesign-vue-next' }
  const vueTriggers = ['/pr-vue-next', '/pr-mobile-vue'] as const
  const template = '### 📝 更新日志\r\n\r\n#### tdesign-vue-next\r\n\r\n#### tdesign-mobile-vue\r\n'

  it.each(vueTriggers)('updates Common once for both Vue packages via %s', async (trigger) => {
    expect(prCommands[trigger].targetRepo).toBe('tdesign-vue-next')
    mocks.getPrData.mockResolvedValue({
      merged: true,
      user: { login: 'contributor' },
      body: '### 📝 更新日志\r\n\r\n- fix(Button): shared CSS\r\n',
    })

    await useTrigger(context('tdesign-common', trigger))

    expect(mocks.gitConstructor).toHaveBeenCalledWith(vueTarget)
    expect(mocks.createBranch).toHaveBeenCalledWith('chore/submodule/common-pr-42')
    expect(mocks.updateSubmodule).toHaveBeenCalledWith('packages/common')
    if (trigger === '/pr-mobile-vue') {
      expect(mocks.corepackEnable).toHaveBeenCalled()
      expect(mocks.exec).toHaveBeenCalledWith('pnpm', ['run', 'api:css:mobile', 'all'], vueDir)
    }
    else {
      expect(mocks.exec).not.toHaveBeenCalled()
    }
    const [,, body] = mocks.createPR.mock.calls[0]
    const entry = '- fix(Button): shared CSS @contributor ([common#42](https://github.com/Tencent/tdesign-common/pull/42))'
    expect(body).toBe(`### 📝 更新日志\r\n\r\n#### tdesign-vue-next\r\n\r\n${entry}\r\n\r\n#### tdesign-mobile-vue\r\n\r\n${entry}\r\n`)
  })

  it.each(vueTriggers)('updates the shared Icons catalog, snapshots, and changelogs via %s', async (trigger) => {
    mocks.getChangelogFromRepo.mockResolvedValue('## 🌈 0.6.13\n### 🚀 Features\n- Add icon')
    mocks.getPrTemplateFromRepo.mockResolvedValue(template)

    await useTrigger(context('tdesign-icons', trigger))

    expect(mocks.gitConstructor).toHaveBeenCalledWith(vueTarget)
    expect(mocks.bumpIconsVersion).toHaveBeenCalledWith('pnpm', 'tdesign-vue-next')
    expect(mocks.getChangelogFromRepo).toHaveBeenCalledWith('Tencent', 'tdesign-icons', 'packages/vue-next/CHANGELOG.md', '0.6.13')
    expect(mocks.createBranch).toHaveBeenCalledWith('chore/icon/tdesign-icons-vue-next/0.6.13')
    expect(mocks.exec).toHaveBeenCalledWith('pnpm', ['run', 'test:vue:update'], vueDir)
    expect(mocks.exec).toHaveBeenCalledWith('pnpm', ['run', 'test:mobile:update'], vueDir)
    const [,, body] = mocks.createPR.mock.calls[0]
    const entry = '- feat(Icon): Add icon @contributor ([icons#42](https://github.com/Tencent/tdesign-icons/pull/42))'
    expect(body).toBe(`### 📝 更新日志\r\n\r\n#### tdesign-vue-next\r\n\r\n${entry}\r\n\r\n#### tdesign-mobile-vue\r\n\r\n${entry}\r\n`)
  })

  it.each(vueTriggers)('updates the shared site catalog via %s', async (trigger) => {
    await useTrigger(context('tdesign', trigger))

    expect(mocks.gitConstructor).toHaveBeenCalledWith(vueTarget)
    expect(mocks.createBranch).toHaveBeenCalledWith('chore/site-deps/pr-42')
    expect(mocks.bumpSiteDeps).toHaveBeenCalledWith('pnpm', 'tdesign-vue-next', ['@tdesign/site-components', '@tdesign/theme-generator'], undefined)
  })

  it.each([
    ['tdesign-icons', 'chore/icon/tdesign-icons-vue-next/0.6.13'],
    ['tdesign', 'chore/site-deps/pr-42'],
  ])('links the existing %s PR for the mobile alias', async (repo, branch) => {
    const url = 'https://github.com/Tencent/tdesign-vue-next/pull/123'
    mocks.findOpenPrByHead.mockResolvedValue({ html_url: url })

    await useTrigger(context(repo, '/pr-mobile-vue', false))

    expect(mocks.findOpenPrByHead).toHaveBeenCalledWith(branch)
    expect(mocks.gitConstructor).not.toHaveBeenCalled()
    expect(mocks.addComment).toHaveBeenCalledWith(42, expect.stringContaining(url))
  })
})
