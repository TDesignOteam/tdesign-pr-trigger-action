import type { TriggerContext } from '../../src/commands/types'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { updateCoverageOnPr } from '../../src/tdesign/operations/update-coverage'

const mocks = vi.hoisted(() => ({
  getPrData: vi.fn(),
  addComment: vi.fn(),
  updateComment: vi.fn(),
  clone: vi.fn(),
  fetchPullRequestHead: vi.fn(),
  initSubmodule: vi.fn(),
  mergeWithStrategy: vi.fn(),
  isNeedCommit: vi.fn(),
  commitAll: vi.fn(),
  pushToRepo: vi.fn(),
  exec: vi.fn(),
  corepackEnable: vi.fn(),
}))

vi.mock('@actions/exec', () => ({ exec: mocks.exec }))

vi.mock('../../src/utils', () => ({
  corepackEnable: mocks.corepackEnable,
  GithubHelper: class {
    getPrData = mocks.getPrData
    addComment = mocks.addComment
    updateComment = mocks.updateComment
  },
  GitHelper: class {
    clone = mocks.clone
    fetchPullRequestHead = mocks.fetchPullRequestHead
    initSubmodule = mocks.initSubmodule
    mergeWithStrategy = mocks.mergeWithStrategy
    isNeedCommit = mocks.isNeedCommit
    commitAll = mocks.commitAll
    pushToRepo = mocks.pushToRepo
  },
}))

function createContext(args?: string): TriggerContext {
  return {
    owner: 'Tencent',
    repo: 'tdesign-react',
    pr_number: 42,
    token: 'test-token',
    trigger: '/update-coverage',
    dry_run: true,
    args,
  }
}

describe('/update-coverage [pc|mobile]', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    mocks.getPrData.mockResolvedValue({
      merged: false,
      head: {
        repo: { full_name: 'contributor/tdesign-react' },
        ref: 'feature',
      },
    })
    mocks.isNeedCommit.mockResolvedValue(true)
    mocks.addComment.mockResolvedValue({ id: 101 })
  })

  const config = {
    targetRepo: 'tdesign-react',
    coverageScript: { pc: 'generate:coverage-badge', mobile: 'generate:coverage-badge:mobile' },
    recursiveScripts: false,
  } as const

  it.each([
    { args: 'pc', script: 'generate:coverage-badge' },
    { args: 'mobile', script: 'generate:coverage-badge:mobile' },
  ])('带 $args 参数时只运行对应端的覆盖率脚本', async ({ args, script }) => {
    await updateCoverageOnPr(createContext(args), config)

    expect(mocks.addComment).toHaveBeenCalledWith(42, expect.stringContaining(args))
    expect(mocks.updateComment).toHaveBeenCalledWith(101, expect.stringMatching(/✅.*完成/))
    expect(mocks.exec.mock.calls).toEqual([
      [
        'pnpm',
        ['install'],
        { cwd: './tdesign-react' },
      ],
      [
        'pnpm',
        ['run', script],
        { cwd: './tdesign-react' },
      ],
    ])
  })

  it('不带参数时两端覆盖率都更新', async () => {
    await updateCoverageOnPr(createContext(), config)

    expect(mocks.exec.mock.calls).toEqual([
      [
        'pnpm',
        ['install'],
        { cwd: './tdesign-react' },
      ],
      [
        'pnpm',
        ['run', 'generate:coverage-badge'],
        { cwd: './tdesign-react' },
      ],
      [
        'pnpm',
        ['run', 'generate:coverage-badge:mobile'],
        { cwd: './tdesign-react' },
      ],
    ])
  })

  it('未拆分端的配置忽略参数照常运行', async () => {
    await updateCoverageOnPr(createContext('pc'), {
      targetRepo: 'tdesign-react',
      coverageScript: 'generate:coverage-badge',
      recursiveScripts: false,
    })

    expect(mocks.exec.mock.calls).toEqual([
      [
        'pnpm',
        ['install'],
        { cwd: './tdesign-react' },
      ],
      [
        'pnpm',
        ['run', 'generate:coverage-badge'],
        { cwd: './tdesign-react' },
      ],
    ])
  })

  it('参数不是 pc / mobile 时提示用法', async () => {
    await expect(updateCoverageOnPr(createContext('web'), config)).rejects.toThrow('未支持的端别: web')
    expect(mocks.addComment).not.toHaveBeenCalled()
    expect(mocks.exec).not.toHaveBeenCalled()
    expect(mocks.pushToRepo).not.toHaveBeenCalled()
  })
})
