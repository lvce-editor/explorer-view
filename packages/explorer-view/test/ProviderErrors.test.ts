import { afterEach, beforeEach, expect, jest, test } from '@jest/globals'
import { DialogWorker, RendererWorker } from '@lvce-editor/rpc-registry'
import type { ExplorerItem } from '../src/parts/ExplorerItem/ExplorerItem.ts'
import type { ExplorerState } from '../src/parts/ExplorerState/ExplorerState.ts'
import { acceptEdit } from '../src/parts/AcceptEdit/AcceptEdit.ts'
import { createDefaultState } from '../src/parts/CreateDefaultState/CreateDefaultState.ts'
import * as DirentType from '../src/parts/DirentType/DirentType.ts'
import { expandAll } from '../src/parts/ExpandAll/ExpandAll.ts'
import { expandRecursively } from '../src/parts/ExpandRecursively/ExpandRecursively.ts'
import * as ExplorerEditingType from '../src/parts/ExplorerEditingType/ExplorerEditingType.ts'
import { handleArrowRight } from '../src/parts/HandleArrowRight/HandleArrowRight.ts'
import { handleClick } from '../src/parts/HandleClick/HandleClick.ts'
import { handleLateRefresh } from '../src/parts/HandleLateRefresh/HandleLateRefresh.ts'
import { handlePasteCopy } from '../src/parts/HandlePasteCopy/HandlePasteCopy.ts'
import { handleWorkspaceRefresh } from '../src/parts/HandleWorkspaceRefresh/HandleWorkspaceRefresh.ts'
import { newFile } from '../src/parts/NewFile/NewFile.ts'
import { refresh, refreshExplorer } from '../src/parts/Refresh/Refresh.ts'

beforeEach(() => {
  jest.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  jest.useRealTimers()
  jest.restoreAllMocks()
})

const a: ExplorerItem = { depth: 1, name: 'a', selected: false, type: DirentType.Directory, uri: '/test/a' }
const b: ExplorerItem = { depth: 1, name: 'b', selected: false, type: DirentType.Directory, uri: '/test/b' }

const createState = (items: readonly ExplorerItem[] = [a, b]): ExplorerState => ({
  ...createDefaultState(),
  items,
  root: '/test',
})

const mockDialog = (): ReturnType<typeof DialogWorker.registerMockRpc> => {
  return DialogWorker.registerMockRpc({ 'ConfirmPrompt.prompt': () => true })
}

const message = ['ConfirmPrompt.prompt', 'connection lost', undefined]

const mockFolders = (folders: Readonly<Record<string, readonly unknown[] | Error>>): ReturnType<typeof RendererWorker.registerMockRpc> => {
  return RendererWorker.registerMockRpc({
    'FileSystem.readDirWithFileTypes'(uri: string) {
      const result = folders[uri]
      if (result instanceof Error) {
        throw result
      }
      return result
    },
    'FileSystem.writeFile'() {},
  })
}

const rootDirents = [
  { name: 'a', type: DirentType.Directory },
  { name: 'b', type: DirentType.Directory },
]
const bDirents = [{ name: 'b1.txt', type: DirentType.File }]
const error = new Error('connection lost')

test('a folder that cannot be read stays collapsed', async () => {
  using _rendererRpc = mockFolders({ '/test/a': error })
  using dialogRpc = mockDialog()
  const state = createState()

  const result = await handleClick(state, 0)

  expect(result.items).toStrictEqual([a, b])
  expect(result.focusedIndex).toBe(0)
  expect(dialogRpc.invocations).toStrictEqual([message])
})

test('a remembered expanded child does not hide that a folder cannot be read', async () => {
  using _rendererRpc = mockFolders({ '/test/a': error, '/test/a/nested': [] })
  using dialogRpc = mockDialog()

  const result = await handleClick({ ...createState(), expandedPaths: ['/test/a/nested'] }, 0)

  expect(result.items).toStrictEqual([a, b])
  expect(dialogRpc.invocations).toStrictEqual([message])
})

test('expandAll expands the folders that can be read', async () => {
  using _rendererRpc = mockFolders({ '/test/a': error, '/test/b': bDirents })
  using dialogRpc = mockDialog()

  const result = await expandAll(createState())

  expect(result.items.map((item) => [item.name, item.type])).toStrictEqual([
    ['a', DirentType.Directory],
    ['b', DirentType.DirectoryExpanded],
    ['b1.txt', DirentType.File],
  ])
  expect(dialogRpc.invocations).toStrictEqual([message])
})

test('expandRecursively expands the folders that can be read', async () => {
  using _rendererRpc = mockFolders({ '/test': rootDirents, '/test/a': error, '/test/b': bDirents })
  using dialogRpc = mockDialog()

  const result = await expandRecursively({ ...createState(), focusedIndex: -1 })

  expect(result.items.map((item) => item.name)).toStrictEqual(['a', 'b', 'b1.txt'])
  expect(dialogRpc.invocations).toStrictEqual([message])
})

test('commands ignore a focused index without an item', async () => {
  const state = createState([])
  await expect(expandAll(state)).resolves.toBe(state)
  await expect(expandRecursively(state)).resolves.toBe(state)
  await expect(handleArrowRight(state)).resolves.toBe(state)
})

test('refresh keeps the items of folders that cannot be read', async () => {
  const items = [
    { ...a, type: DirentType.DirectoryExpanded },
    { depth: 2, name: 'a1.txt', selected: false, type: DirentType.File, uri: '/test/a/a1.txt' },
    b,
  ]
  using _rendererRpc = mockFolders({ '/test': error, '/test/a': error })
  using dialogRpc = mockDialog()

  const result = await refreshExplorer({ ...createState(items), expandedPaths: ['/test/a'] })

  expect(result.items.map((item) => item.uri)).toStrictEqual(['/test/a', '/test/a/a1.txt', '/test/b'])
  expect(dialogRpc.invocations).toStrictEqual([message])
})

test('refresh removes the items of a deleted folder', async () => {
  using _rendererRpc = mockFolders({ '/test': new Error('ENOENT') })
  const result = await refresh(createState())
  expect(result.items).toStrictEqual([])
})

test('a new file is not started in a folder that cannot be read', async () => {
  using _rendererRpc = mockFolders({ '/test/a': error })
  using dialogRpc = mockDialog()

  const result = await newFile(createState())

  expect(result.editingIndex).toBe(-1)
  expect(result.items).toStrictEqual([a, b])
  expect(dialogRpc.invocations).toStrictEqual([message])
})

test('the input is closed when a file was created in a folder that cannot be read', async () => {
  using _rendererRpc = mockFolders({ '/test': error })
  using dialogRpc = mockDialog()
  const input: ExplorerItem = { depth: 0, name: '', selected: false, type: DirentType.EditingFile, uri: '/test' }

  const result = await acceptEdit({
    ...createState([a, b, input]),
    editingIndex: 2,
    editingType: ExplorerEditingType.CreateFile,
    editingValue: 'new.txt',
    focusedIndex: 2,
  })

  expect(result.editingIndex).toBe(-1)
  expect(result.items.map((item) => item.name)).toStrictEqual(['a', 'b'])
  expect(dialogRpc.invocations).toStrictEqual([message])
})

test('an edit that is being accepted is not accepted again', async () => {
  const { promise, resolve } = Promise.withResolvers<void>()
  using rendererRpc = RendererWorker.registerMockRpc({
    'FileSystem.readDirWithFileTypes': () => [{ name: 'c.txt', type: DirentType.File }],
    'FileSystem.rename': () => promise,
  })
  const state: ExplorerState = {
    ...createState([{ depth: 1, name: 'b.txt', selected: false, type: DirentType.EditingFile, uri: '/test/b.txt' }]),
    editingIndex: 0,
    editingSessionId: 1,
    editingType: ExplorerEditingType.Rename,
    editingValue: 'c.txt',
  }

  const first = acceptEdit(state)
  await expect(acceptEdit(state)).resolves.toBe(state)
  resolve()
  await first

  expect(rendererRpc.invocations.filter(([method]) => method === 'FileSystem.rename')).toHaveLength(1)
})

test('pasting shows that the target folder cannot be read', async () => {
  using rendererRpc = mockFolders({ '/test/a': error })
  using dialogRpc = mockDialog()

  const result = await handlePasteCopy(createState(), { files: ['/test/c.txt'], source: 'gnomeCopiedFiles', type: 'copy' })

  expect(result.items).toStrictEqual([a, b])
  expect(rendererRpc.invocations.some(([method]) => method === 'FileSystem.copy')).toBe(false)
  expect(dialogRpc.invocations).toStrictEqual([message])
})

test('a slow workspace refresh does not block its caller and is displayed later', async () => {
  jest.useFakeTimers()
  const { promise, resolve } = Promise.withResolvers<readonly unknown[]>()
  using rendererRpc = RendererWorker.registerMockRpc({
    'FileSystem.readDirWithFileTypes': () => promise,
    'Viewlet.executeViewletCommand'() {},
  })
  const state = createState()
  const { uid } = state

  const refreshed = handleWorkspaceRefresh(state)
  await jest.advanceTimersByTimeAsync(1000)
  await expect(refreshed).resolves.toBe(state)
  resolve([...rootDirents, { name: 'c.txt', type: DirentType.File }])
  await jest.advanceTimersByTimeAsync(0)

  expect(rendererRpc.invocations).toContainEqual(['Viewlet.executeViewletCommand', uid, 'handleLateRefresh'])
  const result = await handleLateRefresh(state)
  expect(result.items.map((item) => item.name)).toStrictEqual(['a', 'b', 'c.txt'])
  await expect(handleLateRefresh(result)).resolves.toBe(result)
})
