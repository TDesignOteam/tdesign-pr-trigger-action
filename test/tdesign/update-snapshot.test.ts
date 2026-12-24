import type { TriggerContext } from '../../src/commands/types'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { updateSnapshotOnPr } from '../../src/tdesign/operations/update-snapshot'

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
    repo: 'tdesign-vue-next',
    pr_number: 42,
    token: 'test-token',
    trigger: '/update-snapshot',
    dry_run: true,
    args,
  }
}

describe('/update-snapshot [web|mobile|chat]', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    // 评论中的 CI 链接取自环境变量，固定取值避免测试结果受运行环境影响
    vi.stubEnv('GITHUB_SERVER_URL', 'https://github.com')
    vi.stubEnv('GITHUB_REPOSITORY', 'Tencent/tdesign-vue-next')
    vi.stubEnv('GITHUB_RUN_ID', '123456')
    mocks.getPrData.mockResolvedValue({
      merged: false,
      head: {
        repo: { full_name: 'contributor/tdesign-vue-next' },
        ref: 'feature',
      },
    })
    mocks.isNeedCommit.mockResolvedValue(true)
    mocks.addComment.mockResolvedValue({ id: 101 })
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  const config = {
    targetRepo: 'tdesign-vue-next',
    snapshotScript: { web: 'test:web:update', mobile: 'test:mobile:update', chat: 'test:chat:update' },
    recursiveScripts: false,
  } as const

  it.each([
    { args: 'web', script: 'test:web:update' },
    { args: 'mobile', script: 'test:mobile:update' },
    { args: 'chat', script: 'test:chat:update' },
  ])('带 $args 参数时只运行对应端的快照脚本', async ({ args, script }) => {
    await updateSnapshotOnPr(createContext(args), config)

    expect(mocks.addComment).toHaveBeenCalledWith(42, expect.stringContaining(args))
    expect(mocks.updateComment).toHaveBeenCalledWith(101, expect.stringMatching(/✅.*完成/))
    expect(mocks.exec.mock.calls).toEqual([
      [
        'pnpm',
        ['install'],
        { cwd: './tdesign-vue-next' },
      ],
      [
        'pnpm',
        ['run', script],
        { cwd: './tdesign-vue-next' },
      ],
    ])
  })

  it('不带参数时所有端的快照都更新', async () => {
    await updateSnapshotOnPr(createContext(), config)

    expect(mocks.exec.mock.calls).toEqual([
      [
        'pnpm',
        ['install'],
        { cwd: './tdesign-vue-next' },
      ],
      [
        'pnpm',
        ['run', 'test:web:update'],
        { cwd: './tdesign-vue-next' },
      ],
      [
        'pnpm',
        ['run', 'test:mobile:update'],
        { cwd: './tdesign-vue-next' },
      ],
      [
        'pnpm',
        ['run', 'test:chat:update'],
        { cwd: './tdesign-vue-next' },
      ],
    ])
  })

  it.each([
    { script: 'test:update' },
    {
      script: ['test:unit', 'test:snap'],
    },
  ])('未拆分端的 $script 配置忽略参数照常运行', async ({ script }) => {
    await updateSnapshotOnPr(createContext('web'), {
      targetRepo: 'tdesign-vue-next',
      snapshotScript: script,
      recursiveScripts: false,
    })

    const commands = (Array.isArray(script)
      ? script
      : [script]).map(name => [
      'pnpm',
      ['run', name],
      { cwd: './tdesign-vue-next' },
    ])
    expect(mocks.exec.mock.calls).toEqual([
      [
        'pnpm',
        ['install'],
        { cwd: './tdesign-vue-next' },
      ],
      ...commands,
    ])
  })

  it('配置未声明的端别时提示用法', async () => {
    await expect(updateSnapshotOnPr(createContext('chat'), {
      targetRepo: 'tdesign-vue-next',
      snapshotScript: { web: 'test:web:update', mobile: 'test:mobile:update' },
      recursiveScripts: false,
    })).rejects.toThrow('未支持的端别: chat，当前仓库仅支持 web / mobile')
    expect(mocks.addComment).not.toHaveBeenCalled()
    expect(mocks.exec).not.toHaveBeenCalled()
  })

  it('参数不是 web / mobile / chat 时提示用法', async () => {
    await expect(updateSnapshotOnPr(createContext('pc'), config)).rejects.toThrow('未支持的端别: pc，仅支持 web / mobile / chat')
    expect(mocks.addComment).not.toHaveBeenCalled()
    expect(mocks.exec).not.toHaveBeenCalled()
    expect(mocks.pushToRepo).not.toHaveBeenCalled()
  })

  it('快照脚本失败时评论改为失败状态并抛出错误', async () => {
    mocks.exec.mockRejectedValueOnce(new Error('snapshot failed'))

    await expect(updateSnapshotOnPr(createContext('web'), config)).rejects.toThrow('snapshot failed')

    expect(mocks.updateComment).toHaveBeenCalledWith(101, expect.stringMatching(/❌.*snapshot failed/))
    expect(mocks.commitAll).not.toHaveBeenCalled()
    expect(mocks.pushToRepo).not.toHaveBeenCalled()
  })

  it('错误信息过长时评论只保留截断后的首行', async () => {
    mocks.exec.mockRejectedValueOnce(new Error(`first line ${'x'.repeat(500)}\nstack line 1\nstack line 2`))

    await expect(updateSnapshotOnPr(createContext('web'), config)).rejects.toThrow()

    const [, body] = mocks.updateComment.mock.calls[0]
    expect(body).not.toContain('stack line')
    expect(body.length).toBeLessThan(400)
    expect(body).toContain('first line xxx')
  })
})
