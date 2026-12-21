import { test, expect } from '@jest/globals'
import { RendererWorker } from '@lvce-editor/rpc-registry'
import type { ExplorerState } from '../src/parts/ExplorerState/ExplorerState.ts'
import { createDefaultState } from '../src/parts/CreateDefaultState/CreateDefaultState.ts'
import * as DirentType from '../src/parts/DirentType/DirentType.ts'
import { handlePasteCopy } from '../src/parts/HandlePasteCopy/HandlePasteCopy.ts'

test('should focus on first newly created file after paste copy', async () => {
  let readCount = 0
  using mockRpc = RendererWorker.registerMockRpc({
    'FileSystem.copy'() {
      return undefined
    },
    'FileSystem.readDirWithFileTypes'() {
      readCount++
      return readCount === 1
        ? [{ name: 'index.js', type: DirentType.File }]
        : [
            { name: 'index.js', type: DirentType.File },
            { name: 'index copy.js', type: DirentType.File },
          ]
    },
    'IconTheme.getIcons'() {
      return ['', '']
    },
    'Preferences.get'() {
      return false
    },
  })

  const initialState: ExplorerState = {
    ...createDefaultState(),
    focusedIndex: 0,
    items: [{ depth: 0, name: 'index.js', selected: false, type: DirentType.File, uri: '/test/index.js' }],
    root: '/test',
  }

  const nativeFiles = {
    files: ['/source/index.js'],
    source: 'gnomeCopiedFiles' as const,
    type: 'copy' as const,
  }

  const result = await handlePasteCopy(initialState, nativeFiles)

  expect(result).toBeDefined()
  expect(result.items).toHaveLength(2)
  const focusedItem = result.items[result.focusedIndex]
  expect(focusedItem.uri).toBe('/test/index copy.js')
  expect(result.focused).toBe(true)
  expect(mockRpc.invocations.filter(([method]) => method !== 'FileSystem.getDirectoryVersion')).toStrictEqual([
    ['FileSystem.readDirWithFileTypes', '/test'],
    ['FileSystem.copy', '/source/index.js', '/test/index copy.js'],
    ['FileSystem.readDirWithFileTypes', '/test'],
  ])
})

test('should handle paste copy with multiple files and focus on first', async () => {
  let readCount = 0
  using mockRpc = RendererWorker.registerMockRpc({
    'FileSystem.copy'() {
      return undefined
    },
    'FileSystem.readDirWithFileTypes'() {
      readCount++
      return readCount === 1
        ? [
            { name: 'file1.txt', type: DirentType.File },
            { name: 'file2.txt', type: DirentType.File },
          ]
        : [
            { name: 'file1.txt', type: DirentType.File },
            { name: 'file1 copy.txt', type: DirentType.File },
            { name: 'file2.txt', type: DirentType.File },
            { name: 'file2 copy.txt', type: DirentType.File },
          ]
    },
    'IconTheme.getIcons'() {
      return ['', '', '', '']
    },
    'Preferences.get'() {
      return false
    },
  })

  const initialState: ExplorerState = {
    ...createDefaultState(),
    focusedIndex: 0,
    items: [
      { depth: 0, name: 'file1.txt', selected: false, type: DirentType.File, uri: '/test/file1.txt' },
      { depth: 0, name: 'file2.txt', selected: false, type: DirentType.File, uri: '/test/file2.txt' },
    ],
    root: '/test',
  }

  const nativeFiles = {
    files: ['/source/file1.txt', '/source/file2.txt'],
    source: 'gnomeCopiedFiles' as const,
    type: 'copy' as const,
  }

  const result = await handlePasteCopy(initialState, nativeFiles)

  expect(result).toBeDefined()
  expect(result.items).toHaveLength(4)
  const focusedItem = result.items[result.focusedIndex]
  expect(focusedItem.uri).toBe('/test/file1 copy.txt')
  expect(result.focused).toBe(true)
  expect(mockRpc.invocations.filter(([method]) => method !== 'FileSystem.getDirectoryVersion')).toStrictEqual([
    ['FileSystem.readDirWithFileTypes', '/test'],
    ['FileSystem.copy', '/source/file1.txt', '/test/file1 copy.txt'],
    ['FileSystem.copy', '/source/file2.txt', '/test/file2 copy.txt'],
    ['FileSystem.readDirWithFileTypes', '/test'],
  ])
})

test('should handle paste copy with empty files array', async () => {
  using mockRpc = RendererWorker.registerMockRpc({
    'FileSystem.readDirWithFileTypes'() {
      return []
    },
    'IconTheme.getIcons'() {
      return []
    },
    'Preferences.get'() {
      return false
    },
  })

  const initialState: ExplorerState = {
    ...createDefaultState(),
    focusedIndex: 0,
    items: [],
    root: '/test',
  }

  const nativeFiles = {
    files: [],
    source: 'gnomeCopiedFiles' as const,
    type: 'copy' as const,
  }

  const result = await handlePasteCopy(initialState, nativeFiles)

  expect(result).toBeDefined()
  expect(result.items).toHaveLength(0)
  expect(result.focusedIndex).toBe(0)
  expect(mockRpc.invocations.filter(([method]) => method !== 'FileSystem.getDirectoryVersion')).toStrictEqual([
    ['FileSystem.readDirWithFileTypes', '/test'],
    ['FileSystem.readDirWithFileTypes', '/test'],
  ])
})

test('should preserve existing file when pasting into collapsed folder', async () => {
  using mockRpc = RendererWorker.registerMockRpc({
    'FileSystem.copy'() {},
    'FileSystem.readDirWithFileTypes'(path: string) {
      if (path === '/test/target') {
        return [{ name: 'file.txt', type: DirentType.File }]
      }
      return [
        { name: 'file.txt', type: DirentType.File },
        { name: 'target', type: DirentType.Directory },
      ]
    },
    'IconTheme.getIcons'() {
      return ['', '']
    },
    'Preferences.get'() {
      return false
    },
  })
  const initialState: ExplorerState = {
    ...createDefaultState(),
    focusedIndex: 1,
    items: [
      { depth: 0, name: 'file.txt', selected: false, type: DirentType.File, uri: '/test/file.txt' },
      { depth: 0, name: 'target', selected: false, type: DirentType.Directory, uri: '/test/target' },
    ],
    root: '/test',
  }
  const nativeFiles = {
    files: ['/test/file.txt'],
    source: 'gnomeCopiedFiles' as const,
    type: 'copy' as const,
  }

  await handlePasteCopy(initialState, nativeFiles)

  expect(mockRpc.invocations.filter(([method]) => method !== 'FileSystem.getDirectoryVersion')).toStrictEqual([
    ['FileSystem.readDirWithFileTypes', '/test/target'],
    ['FileSystem.copy', '/test/file.txt', '/test/target/file copy.txt'],
    ['FileSystem.readDirWithFileTypes', '/test'],
  ])
})

test('should duplicate focused folder next to itself when pasting the copied folder', async () => {
  let readCount = 0
  using mockRpc = RendererWorker.registerMockRpc({
    'FileSystem.copy'() {
      return undefined
    },
    'FileSystem.readDirWithFileTypes'() {
      readCount++
      return readCount === 1
        ? [{ name: 'a', type: DirentType.Directory }]
        : [
            { name: 'a', type: DirentType.Directory },
            { name: 'a copy', type: DirentType.Directory },
          ]
    },
    'IconTheme.getIcons'() {
      return ['', '']
    },
    'Preferences.get'() {
      return false
    },
  })

  const initialState: ExplorerState = {
    ...createDefaultState(),
    focusedIndex: 0,
    items: [{ depth: 0, name: 'a', selected: true, type: DirentType.Directory, uri: '/test/a' }],
    root: '/test',
  }

  const nativeFiles = {
    files: ['/test/a'],
    source: 'gnomeCopiedFiles' as const,
    type: 'copy' as const,
  }

  const result = await handlePasteCopy(initialState, nativeFiles)

  expect(result.items.map((item) => item.uri)).toStrictEqual(['/test/a', '/test/a copy'])
  expect(result.items[result.focusedIndex].uri).toBe('/test/a copy')
  expect(mockRpc.invocations.filter(([method]) => method !== 'FileSystem.getDirectoryVersion')).toStrictEqual([
    ['FileSystem.readDirWithFileTypes', '/test'],
    ['FileSystem.copy', '/test/a', '/test/a copy'],
    ['FileSystem.readDirWithFileTypes', '/test'],
  ])
})
