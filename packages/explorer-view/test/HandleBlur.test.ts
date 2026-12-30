import { expect, test } from '@jest/globals'
import { RendererWorker } from '@lvce-editor/rpc-registry'
import type { ExplorerState } from '../src/parts/ExplorerState/ExplorerState.ts'
import { createDefaultState } from '../src/parts/CreateDefaultState/CreateDefaultState.ts'
import * as DirentType from '../src/parts/DirentType/DirentType.ts'
import * as ExplorerEditingType from '../src/parts/ExplorerEditingType/ExplorerEditingType.ts'
import * as FocusId from '../src/parts/FocusId/FocusId.ts'
import { handleBlur } from '../src/parts/HandleBlur/HandleBlur.ts'

test('handleBlur - when not editing, clears visual and keyboard focus', async () => {
  const state: ExplorerState = {
    ...createDefaultState(),
    focus: FocusId.List,
  }
  const newState = await handleBlur(state)
  expect(newState.focused).toBe(false)
  expect(newState.focus).toBe(FocusId.None)
})

test.skip('handleBlur - when editing, keeps state unchanged', async () => {
  using mockRpc = RendererWorker.registerMockRpc({
    'FileSystem.writeFile'() {
      return
    },
    'IconTheme.getFileIcon'() {
      return ''
    },
    'IconTheme.getIcons'() {
      return Array(1).fill('')
    },
  })
  const state: ExplorerState = {
    ...createDefaultState(),
    editingIndex: 0,
    editingType: ExplorerEditingType.CreateFile,
    editingValue: 'created.txt',
    items: [
      {
        depth: 0,
        name: '1',
        selected: false,
        type: DirentType.File,
        uri: '1',
      },
    ],
  }
  const newState = await handleBlur(state)
  expect(newState).toStrictEqual({
    ...state,
    editingIndex: -1,
    editingType: 0,
    fileIconCache: {
      '1': '',
      '1/created.txt': '',
    },
    focus: 1,
    focusedIndex: 1,
    icons: ['', ''],
    maxLineY: 2,
  })
  expect(mockRpc.invocations).toStrictEqual([
    ['FileSystem.writeFile', '1/created.txt', ''],
    ['IconTheme.getFileIcon', { depth: 0, name: '1', selected: false, type: DirentType.File, uri: '1' }],
    [
      'IconTheme.getIcons',
      [
        { depth: 0, name: '1', selected: false, type: DirentType.File, uri: '1' },
        { depth: 0, name: 'created.txt', selected: false, type: DirentType.File, uri: '1/created.txt' },
      ],
    ],
  ])
})

test('handleBlur - when not caused by the context menu, clears selection', async () => {
  const state: ExplorerState = {
    ...createDefaultState(),
    focusedIndex: 0,
    items: [
      { depth: 0, name: 'a.txt', selected: true, type: DirentType.File, uri: '/a.txt' },
      { depth: 0, name: 'b.txt', selected: true, type: DirentType.File, uri: '/b.txt' },
    ],
  }
  const newState = await handleBlur(state)
  expect(newState.items.map((item) => item.selected)).toStrictEqual([false, false])
  expect(newState.focusedIndex).toBe(0)
})

test('handleBlur - when caused by the context menu, keeps selection and focused index', async () => {
  const state: ExplorerState = {
    ...createDefaultState(),
    focus: FocusId.List,
    focused: false,
    focusedIndex: 1,
    isContextMenuOpen: true,
    items: [
      { depth: 0, name: 'a.txt', selected: true, type: DirentType.File, uri: '/a.txt' },
      { depth: 0, name: 'b.txt', selected: true, type: DirentType.File, uri: '/b.txt' },
      { depth: 0, name: 'c.txt', selected: false, type: DirentType.File, uri: '/c.txt' },
    ],
  }
  const newState = await handleBlur(state)
  expect(newState.items.map((item) => item.selected)).toStrictEqual([true, true, false])
  expect(newState.focusedIndex).toBe(1)
  expect(newState.focus).toBe(FocusId.None)
  expect(newState.focused).toBe(false)
  expect(newState.isContextMenuOpen).toBe(false)
})
