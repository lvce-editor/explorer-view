import { test, expect } from '@jest/globals'
import { jest } from '@jest/globals'
import { DialogWorker, RendererWorker } from '@lvce-editor/rpc-registry'
import type { ExplorerState } from '../src/parts/ExplorerState/ExplorerState.ts'
import { createDefaultState } from '../src/parts/CreateDefaultState/CreateDefaultState.ts'
import { Directory, DirectoryExpanded, File } from '../src/parts/DirentType/DirentType.ts'
import * as DirentType from '../src/parts/DirentType/DirentType.ts'
import { handleBlur } from '../src/parts/HandleBlur/HandleBlur.ts'
import { handleContextMenuAtIndex } from '../src/parts/HandleContextMenuAtIndex/HandleContextMenuAtIndex.ts'
import { removeDirent } from '../src/parts/RemoveDirent/RemoveDirent.ts'

test('removeDirent - removes focused item', async () => {
  using mockRpc = RendererWorker.registerMockRpc({
    'FileSystem.readDirWithFileTypes'() {
      return []
    },
    'FileSystem.remove'() {
      return
    },
    'IconTheme.getFileIcon'() {
      return ''
    },
    'IconTheme.getFolderIcon'() {
      return ''
    },
    'IconTheme.getIcons'() {
      return []
    },
  })

  const state: ExplorerState = {
    ...createDefaultState(),
    confirmDelete: false,
    focusedIndex: 0,
    items: [{ depth: 0, name: 'file1.txt', selected: false, type: File, uri: '/file1.txt' }],
  }

  const result = await removeDirent(state)
  expect(result.items).toHaveLength(0)
  expect(result.focusedIndex).toBe(-1)
  expect(mockRpc.invocations.filter(([method]) => method !== 'FileSystem.getDirectoryVersion')).toStrictEqual([
    ['FileSystem.remove', '/file1.txt'],
    ['FileSystem.readDirWithFileTypes', '/'],
  ])
})

test('removeDirent - confirmation displays remote path and removes original uri', async () => {
  using dialogRpc = DialogWorker.registerMockRpc({
    'ConfirmPrompt.prompt'(message: string) {
      expect(message).toBe('Are you sure you want to delete "/home/test/file1.txt"?')
      return true
    },
  })
  using rendererRpc = RendererWorker.registerMockRpc({
    'FileSystem.readDirWithFileTypes'() {
      return []
    },
    'FileSystem.remove'() {
      return
    },
    'IconTheme.getFileIcon'() {
      return ''
    },
    'IconTheme.getFolderIcon'() {
      return ''
    },
    'IconTheme.getIcons'() {
      return []
    },
  })
  const uri = 'remote-server://server-hash/home/test/file1.txt'
  const state: ExplorerState = {
    ...createDefaultState(),
    confirmDelete: true,
    focusedIndex: 0,
    items: [{ depth: 0, name: 'file1.txt', selected: false, type: File, uri }],
  }

  await removeDirent(state)
  expect(dialogRpc.invocations).toStrictEqual([['ConfirmPrompt.prompt', 'Are you sure you want to delete "/home/test/file1.txt"?', undefined]])
  expect(rendererRpc.invocations).toStrictEqual([
    ['FileSystem.remove', uri],
    ['FileSystem.getDirectoryVersion', '/'],
    ['FileSystem.readDirWithFileTypes', '/'],
  ])
})

test('removeDirent - cancelling confirmation does not remove the original uri', async () => {
  using dialogRpc = DialogWorker.registerMockRpc({
    'ConfirmPrompt.prompt'() {
      return false
    },
  })
  using rendererRpc = RendererWorker.registerMockRpc({})
  const state: ExplorerState = {
    ...createDefaultState(),
    confirmDelete: true,
    focusedIndex: 0,
    items: [{ depth: 0, name: 'file1.txt', selected: false, type: File, uri: 'remote-server://server-hash/home/test/file1.txt' }],
  }

  const result = await removeDirent(state)
  expect(result).toBe(state)
  expect(dialogRpc.invocations).toHaveLength(1)
  expect(rendererRpc.invocations).toStrictEqual([])
})

test('removeDirent - removes multiple selected items', async () => {
  using mockRpc = RendererWorker.registerMockRpc({
    'FileSystem.readDirWithFileTypes'() {
      return []
    },
    'FileSystem.remove'() {
      return
    },
    'IconTheme.getFileIcon'() {
      return ''
    },
    'IconTheme.getFolderIcon'() {
      return ''
    },
    'IconTheme.getIcons'() {
      return []
    },
  })

  const state: ExplorerState = {
    ...createDefaultState(),
    confirmDelete: false,
    focusedIndex: 0,
    items: [
      { depth: 0, name: 'file1.txt', selected: true, type: File, uri: '/file1.txt' },
      { depth: 0, name: 'file2.txt', selected: true, type: File, uri: '/file2.txt' },
    ],
  }

  const result = await removeDirent(state)
  expect(result.items).toHaveLength(0)
  expect(result.focusedIndex).toBe(-1)
  expect(mockRpc.invocations.filter(([method]) => method !== 'FileSystem.getDirectoryVersion')).toStrictEqual([
    ['FileSystem.remove', '/file1.txt'],
    ['FileSystem.remove', '/file2.txt'],
    ['FileSystem.readDirWithFileTypes', '/'],
  ])
})

test('removeDirent - removes focused item and selected items', async () => {
  using mockRpc = RendererWorker.registerMockRpc({
    'FileSystem.readDirWithFileTypes'() {
      return []
    },
    'FileSystem.remove'() {
      return
    },
    'IconTheme.getFileIcon'() {
      return ''
    },
    'IconTheme.getFolderIcon'() {
      return ''
    },
    'IconTheme.getIcons'() {
      return []
    },
  })

  const state: ExplorerState = {
    ...createDefaultState(),
    confirmDelete: false,
    focusedIndex: 0,
    items: [
      { depth: 0, name: 'file1.txt', selected: false, type: File, uri: '/file1.txt' },
      { depth: 0, name: 'file2.txt', selected: true, type: File, uri: '/file2.txt' },
      { depth: 0, name: 'file3.txt', selected: true, type: File, uri: '/file3.txt' },
    ],
  }

  const result = await removeDirent(state)
  expect(result.items).toHaveLength(0)
  expect(result.focusedIndex).toBe(-1)
  expect(mockRpc.invocations.filter(([method]) => method !== 'FileSystem.getDirectoryVersion')).toStrictEqual([
    ['FileSystem.remove', '/file1.txt'],
    ['FileSystem.remove', '/file2.txt'],
    ['FileSystem.remove', '/file3.txt'],
    ['FileSystem.readDirWithFileTypes', '/'],
  ])
})

test('remove file', async () => {
  using mockRpc = RendererWorker.registerMockRpc({
    'FileSystem.readDirWithFileTypes'() {
      return [{ name: 'folder1', type: DirentType.Directory }]
    },
    'FileSystem.remove'() {
      return
    },
    'IconTheme.getFileIcon'() {
      return ''
    },
    'IconTheme.getFolderIcon'() {
      return ''
    },
    'IconTheme.getIcons'() {
      return []
    },
  })

  const state: ExplorerState = {
    ...createDefaultState(),
    confirmDelete: false,
    focusedIndex: 1,
    items: [
      { depth: 0, name: 'folder1', selected: false, type: Directory, uri: '/folder1' },
      { depth: 0, name: 'file1.txt', selected: false, type: File, uri: '/file1.txt' },
    ],
  }

  const result = await removeDirent(state)
  expect(result.items).toHaveLength(1)
  expect(result.items[0].name).toBe('folder1')
  expect(result.focusedIndex).toBe(0)
  expect(mockRpc.invocations.filter(([method]) => method !== 'FileSystem.getDirectoryVersion')).toStrictEqual([
    ['FileSystem.remove', '/file1.txt'],
    ['FileSystem.readDirWithFileTypes', '/'],
  ])
})

test('remove folder with children', async () => {
  RendererWorker.registerMockRpc({
    'FileSystem.readDirWithFileTypes'() {
      return []
    },
    'FileSystem.remove'() {
      return
    },
    'IconTheme.getFileIcon'() {
      return ''
    },
    'IconTheme.getFolderIcon'() {
      return ''
    },
    'IconTheme.getIcons'() {
      return []
    },
  })

  const state: ExplorerState = {
    ...createDefaultState(),
    confirmDelete: false,
    focusedIndex: 0,
    items: [
      { depth: 0, name: 'folder1', selected: false, type: DirectoryExpanded, uri: '/folder1' },
      { depth: 1, name: 'file1.txt', selected: false, type: File, uri: '/folder1/file1.txt' },
    ],
    root: '/',
  }

  const result = await removeDirent(state)
  expect(result.items).toHaveLength(0)
  expect(result.focusedIndex).toBe(-1)
})

test('remove file from expanded folder', async () => {
  RendererWorker.registerMockRpc({
    'FileSystem.readDirWithFileTypes'(path: string) {
      if (path === '/') {
        return [{ name: 'folder1', type: DirentType.Directory }]
      }
      if (path === '/folder1') {
        return []
      }
      return []
    },
    'FileSystem.remove'() {
      return
    },
    'IconTheme.getFileIcon'() {
      return ''
    },
    'IconTheme.getFolderIcon'() {
      return ''
    },
    'IconTheme.getIcons'() {
      return []
    },
  })

  const state: ExplorerState = {
    ...createDefaultState(),
    confirmDelete: false,
    expandedPaths: ['/folder1'],
    focusedIndex: 1,
    items: [
      { depth: 0, name: 'folder1', selected: false, type: DirectoryExpanded, uri: '/folder1' },
      { depth: 1, name: 'file1.txt', selected: false, type: File, uri: '/folder1/file1.txt' },
    ],
  }

  const result = await removeDirent(state)
  expect(result.items).toHaveLength(1)
  expect(result.items[0].name).toBe('folder1')
  expect(result.items[0].type).toBe(DirectoryExpanded)
  expect(result.focusedIndex).toBe(0)
})

test.skip('removeDirent - with confirmation enabled and user confirms', async () => {
  DialogWorker.registerMockRpc({
    'ConfirmPrompt.prompt'(_message?: string) {
      return true
    },
  })
  RendererWorker.registerMockRpc({
    'FileSystem.readDirWithFileTypes'() {
      return []
    },
    'FileSystem.remove'() {
      return
    },
    'IconTheme.getFileIcon'() {
      return ''
    },
    'IconTheme.getFolderIcon'() {
      return ''
    },
    'IconTheme.getIcons'() {
      return []
    },
  })

  const state: ExplorerState = {
    ...createDefaultState(),
    confirmDelete: false,
    focusedIndex: 0,
    items: [{ depth: 0, name: 'file1.txt', selected: false, type: File, uri: '/file1.txt' }],
  }

  const result = await removeDirent(state)
  expect(result.items).toHaveLength(0)
  expect(result.focusedIndex).toBe(-1)
})

test.skip('removeDirent - with confirmation enabled and user cancels', async () => {
  DialogWorker.registerMockRpc({
    'ConfirmPrompt.prompt'(_message?: string) {
      return false
    },
  })

  const state: ExplorerState = {
    ...createDefaultState(),
    confirmDelete: false,
    focusedIndex: 0,
    items: [
      { depth: 0, name: 'file1.txt', selected: true, type: File, uri: '/file1.txt' },
      { depth: 0, name: 'file2.txt', selected: true, type: File, uri: '/file2.txt' },
    ],
  }

  const result = await removeDirent(state)
  expect(result.items).toHaveLength(2)
  expect(result.focusedIndex).toBe(0)
})

test('removeDirent - shows error message when file operation fails', async () => {
  const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {})
  const confirmFn = jest.fn()
  confirmFn.mockImplementation(() => true)
  DialogWorker.registerMockRpc({
    'ConfirmPrompt.prompt'(message?: string) {
      return confirmFn(message)
    },
  })
  RendererWorker.registerMockRpc({
    'FileSystem.readDirWithFileTypes'() {
      return [{ name: 'file1.txt', type: File }]
    },
    'FileSystem.remove'() {
      throw new Error('Permission denied')
    },
    'IconTheme.getFileIcon'() {
      return ''
    },
    'IconTheme.getFolderIcon'() {
      return ''
    },
    'IconTheme.getIcons'() {
      return []
    },
  })

  const state: ExplorerState = {
    ...createDefaultState(),
    confirmDelete: false,
    focusedIndex: 0,
    items: [{ depth: 0, name: 'file1.txt', selected: false, type: File, uri: '/file1.txt' }],
  }

  const result = await removeDirent(state)
  expect(result.items).toStrictEqual([expect.objectContaining({ name: 'file1.txt' })])
  expect(result.focusedIndex).toBe(0)
  expect(confirmFn).toHaveBeenCalledWith('Error: Permission denied Error code: E_EXPLORER_FILE_OPERATION_FAILED.')
  expect(consoleErrorSpy).toHaveBeenCalledTimes(1)
  expect(consoleErrorSpy).toHaveBeenCalledWith(
    expect.objectContaining({
      message: expect.stringContaining('Failed to apply file operations: Permission denied'),
    }),
  )
  consoleErrorSpy.mockRestore()
})

test('removeDirent - shows error message and the remaining files when one of multiple operations fails', async () => {
  const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {})
  const confirmFn = jest.fn()
  confirmFn.mockImplementation(() => true)
  DialogWorker.registerMockRpc({
    'ConfirmPrompt.prompt'(message?: string) {
      return confirmFn(message)
    },
  })
  const names = ['file1.txt', 'file2.txt']
  RendererWorker.registerMockRpc({
    'FileSystem.readDirWithFileTypes'() {
      return names.map((name) => ({ name, type: File }))
    },
    'FileSystem.remove'(uri: string) {
      if (uri === '/file2.txt') {
        throw new Error('Access denied')
      }
      names.shift()
    },
    'IconTheme.getFileIcon'() {
      return ''
    },
    'IconTheme.getFolderIcon'() {
      return ''
    },
    'IconTheme.getIcons'() {
      return []
    },
  })

  const state: ExplorerState = {
    ...createDefaultState(),
    confirmDelete: false,
    focusedIndex: 0,
    items: [
      { depth: 0, name: 'file1.txt', selected: true, type: File, uri: '/file1.txt' },
      { depth: 0, name: 'file2.txt', selected: true, type: File, uri: '/file2.txt' },
    ],
  }

  const result = await removeDirent(state)
  expect(result.items).toStrictEqual([expect.objectContaining({ name: 'file2.txt' })])
  expect(confirmFn).toHaveBeenCalledWith('Error: Access denied Error code: E_EXPLORER_FILE_OPERATION_FAILED.')
  expect(consoleErrorSpy).toHaveBeenCalledTimes(1)
  expect(consoleErrorSpy).toHaveBeenCalledWith(
    expect.objectContaining({
      message: expect.stringContaining('Failed to apply file operations: Access denied'),
    }),
  )
  consoleErrorSpy.mockRestore()
})

test('removeDirent - continues normally when no error occurs', async () => {
  RendererWorker.registerMockRpc({
    'FileSystem.readDirWithFileTypes'() {
      return []
    },
    'FileSystem.remove'() {
      return
    },
    'IconTheme.getFileIcon'() {
      return ''
    },
    'IconTheme.getFolderIcon'() {
      return ''
    },
    'IconTheme.getIcons'() {
      return []
    },
  })

  const state: ExplorerState = {
    ...createDefaultState(),
    confirmDelete: false,
    focusedIndex: 0,
    items: [{ depth: 0, name: 'file1.txt', selected: false, type: File, uri: '/file1.txt' }],
  }

  const result = await removeDirent(state)
  expect(result.items).toHaveLength(0)
  expect(result.focusedIndex).toBe(-1)
})

test('removeDirent - removes every selected item after opening the context menu on a selected item', async () => {
  using mockRpc = RendererWorker.registerMockRpc({
    'ContextMenu.show2'() {},
    'FileSystem.readDirWithFileTypes'() {
      return []
    },
    'FileSystem.remove'() {
      return
    },
    'IconTheme.getFileIcon'() {
      return ''
    },
    'IconTheme.getFolderIcon'() {
      return ''
    },
    'IconTheme.getIcons'() {
      return []
    },
  })

  const state: ExplorerState = {
    ...createDefaultState(),
    confirmDelete: false,
    focusedIndex: 0,
    items: [
      { depth: 0, name: 'file1.txt', selected: true, type: File, uri: '/file1.txt' },
      { depth: 0, name: 'file2.txt', selected: true, type: File, uri: '/file2.txt' },
      { depth: 0, name: 'file3.txt', selected: false, type: File, uri: '/file3.txt' },
    ],
  }

  // Same event order as the real UI: the context menu opens, then the list loses focus, then Delete runs.
  const menuState = await handleContextMenuAtIndex(state, 1, 100, 200)
  const blurredState = await handleBlur(menuState)
  await removeDirent(blurredState)

  expect(mockRpc.invocations.filter(([method]) => method === 'FileSystem.remove')).toStrictEqual([
    ['FileSystem.remove', '/file1.txt'],
    ['FileSystem.remove', '/file2.txt'],
  ])
})
