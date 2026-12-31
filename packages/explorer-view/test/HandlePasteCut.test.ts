import { afterEach, beforeEach, expect, jest, test } from '@jest/globals'
import { DialogWorker, RendererWorker } from '@lvce-editor/rpc-registry'
import type { ExplorerState } from '../src/parts/ExplorerState/ExplorerState.ts'
import { createDefaultState } from '../src/parts/CreateDefaultState/CreateDefaultState.ts'
import * as DirentType from '../src/parts/DirentType/DirentType.ts'
import { handlePasteCut } from '../src/parts/HandlePasteCut/HandlePasteCut.ts'

beforeEach(() => {
  jest.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  jest.restoreAllMocks()
})

const createState = (focusedIndex: number, cutItem: string): ExplorerState => ({
  ...createDefaultState(),
  cutItems: [cutItem],
  focusedIndex,
  items: [
    { depth: 1, name: 'a', selected: false, type: DirentType.Directory, uri: '/test/a' },
    { depth: 1, name: 'b.txt', selected: false, type: DirentType.File, uri: '/test/b.txt' },
    { depth: 1, name: 'c.txt', selected: false, type: DirentType.File, uri: '/test/c.txt' },
  ],
  pasteShouldMove: true,
  root: '/test',
})

const rootDirents = [
  { name: 'a', type: DirentType.Directory },
  { name: 'b.txt', type: DirentType.File },
  { name: 'c.txt', type: DirentType.File },
]

const paste = (state: ExplorerState): Promise<ExplorerState> => {
  const { cutItems } = state
  return handlePasteCut(state, { files: cutItems, source: 'gnomeCopiedFiles', type: 'cut' })
}

test('keeps the files cut when moving them fails', async () => {
  using _rendererRpc = RendererWorker.registerMockRpc({
    'FileSystem.readDirWithFileTypes': () => rootDirents,
    'FileSystem.rename'() {
      throw new Error('connection lost')
    },
  })
  using dialogRpc = DialogWorker.registerMockRpc({ 'ConfirmPrompt.prompt': () => true })

  const result = await paste(createState(0, '/test/b.txt'))

  expect(result).toMatchObject({ cutItems: ['/test/b.txt'], pasteShouldMove: true })
  expect(result.items).toHaveLength(3)
  expect(dialogRpc.invocations).toStrictEqual([['ConfirmPrompt.prompt', expect.stringContaining('connection lost'), undefined]])
})

test('does not move a folder into itself', async () => {
  using rendererRpc = RendererWorker.registerMockRpc({})
  using dialogRpc = DialogWorker.registerMockRpc({ 'ConfirmPrompt.prompt': () => true })

  const result = await paste(createState(0, '/test/a'))

  expect(result.items).toHaveLength(3)
  expect(rendererRpc.invocations).toStrictEqual([])
  expect(dialogRpc.invocations).toStrictEqual([['ConfirmPrompt.prompt', 'Cannot move folder a into a subfolder of itself', undefined]])
})

test('leaves a file that is pasted into its own folder', async () => {
  using rendererRpc = RendererWorker.registerMockRpc({
    'FileSystem.readDirWithFileTypes': () => rootDirents,
  })

  const result = await paste(createState(2, '/test/b.txt'))

  expect(result).toMatchObject({ cutItems: [], focusedIndex: 1, pasteShouldMove: false })
  expect(rendererRpc.invocations.some(([method]) => method === 'FileSystem.rename')).toBe(false)
})
