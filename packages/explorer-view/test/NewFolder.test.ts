import { expect, test } from '@jest/globals'
import { RendererWorker } from '@lvce-editor/rpc-registry'
import type { ExplorerState } from '../src/parts/ExplorerState/ExplorerState.ts'
import { createDefaultState } from '../src/parts/CreateDefaultState/CreateDefaultState.ts'
import * as DirentType from '../src/parts/DirentType/DirentType.ts'
import * as ExplorerEditingType from '../src/parts/ExplorerEditingType/ExplorerEditingType.ts'
import { newFolder } from '../src/parts/NewFolder/NewFolder.ts'

test('newFolder', async () => {
  using mockRpc = RendererWorker.registerMockRpc({
    'FileSystem.readDirWithFileTypes'() {
      return []
    },
    'Focus.setFocus'() {
      return undefined
    },
    'IconTheme.getFolderIcon'() {
      return 'folder-icon'
    },
    'IconTheme.getIcons'() {
      return ['']
    },
    'Preferences.get'() {
      return false
    },
    'Workspace.getUri'() {
      return 'file:///new/path'
    },
  })
  const mockState: ExplorerState = {
    ...createDefaultState(),
    focusedIndex: -1,
    items: [],
    root: 'file:///new/path',
  }

  const result = await newFolder(mockState)
  expect(result).toStrictEqual({
    ...mockState,
    editingIcon: 'folder-icon',
    editingIndex: 0,
    editingSessionId: 1,
    editingType: ExplorerEditingType.CreateFolder,
    editingValue: '',
    focus: 2,
    focusedIndex: 0,
    items: [
      {
        depth: 0,
        name: '',
        posInSet: 1,
        selected: false,
        setSize: 1,
        type: 103,
        uri: 'file:///new/path',
      },
    ],
  })
  expect(mockRpc.invocations).toStrictEqual([['IconTheme.getFolderIcon', { name: '' }]])
})

test('newFolder - no workspace', async () => {
  const state: ExplorerState = {
    ...createDefaultState(),
    root: '',
  }

  const result = await newFolder(state)

  expect(result).toBe(state)
})

test('newFolder reveals the input after many existing child folders', async () => {
  using mockRpc = RendererWorker.registerMockRpc({
    'IconTheme.getFolderIcon'() {
      return 'folder-icon'
    },
  })
  const root = '/workspace'
  const children = Array.from({ length: 30 }, (_, index) => ({
    depth: 1,
    name: `folder-${index}`,
    selected: false,
    type: DirentType.Directory,
    uri: `${root}/parts/folder-${index}`,
  }))
  const state: ExplorerState = {
    ...createDefaultState(),
    focusedIndex: 0,
    height: 100,
    items: [{ depth: 0, name: 'parts', selected: false, type: DirentType.DirectoryExpanded, uri: `${root}/parts` }, ...children],
    maxLineY: 5,
    root,
  }

  const result = await newFolder(state)

  expect(result.items[result.editingIndex].uri).toBe(`${root}/parts`)
  expect(result.editingIndex).toBeGreaterThanOrEqual(result.minLineY)
  expect(result.editingIndex).toBeLessThan(result.maxLineY)
  expect(result.deltaY).toBeGreaterThan(0)
  expect(result.deltaY).toBeLessThanOrEqual(result.items.length * result.itemHeight - result.height)
  expect(mockRpc.invocations).toStrictEqual([['IconTheme.getFolderIcon', { name: '' }]])
})
