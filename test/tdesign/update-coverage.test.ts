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

describe('/update-coverage [web|mobile]', () => {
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
    coverageScript: { web: 'generate:coverage-badge', mobile: 'generate:coverage-badge:mobile' },
    recursiveScripts: false,
  } as const

  it.each([
    { args: 'web', script: 'generate:coverage-badge' },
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
    await updateCoverageOnPr(createContext('web'), {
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

  it('覆盖率不支持 chat 端时提示用法', async () => {
    await expect(updateCoverageOnPr(createContext('chat'), config)).rejects.toThrow('未支持的端别: chat，当前仓库仅支持 web / mobile')
    expect(mocks.addComment).not.toHaveBeenCalled()
    expect(mocks.exec).not.toHaveBeenCalled()
  })

  it('参数不是 web / mobile / chat 时提示用法', async () => {
    await expect(updateCoverageOnPr(createContext('pc'), config)).rejects.toThrow('未支持的端别: pc，仅支持 web / mobile / chat')
    expect(mocks.addComment).not.toHaveBeenCalled()
    expect(mocks.exec).not.toHaveBeenCalled()
    expect(mocks.pushToRepo).not.toHaveBeenCalled()
  })
})
