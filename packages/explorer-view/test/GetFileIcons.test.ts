import { test, expect } from '@jest/globals'
import { IconThemeWorker } from '@lvce-editor/rpc-registry'
import type { ExplorerItem } from '../src/parts/ExplorerItem/ExplorerItem.ts'
import type { FileIconCache } from '../src/parts/FileIconCache/FileIconCache.ts'
import * as DirentType from '../src/parts/DirentType/DirentType.ts'
import * as GetFileIcons from '../src/parts/GetFileIcons/GetFileIcons.ts'

test('getFileIcons - empty dirents', async () => {
  using mockRpc = IconThemeWorker.registerMockRpc({})

  const result = await GetFileIcons.getFileIcons([], {})
  expect(result).toStrictEqual({
    icons: [],
    newFileIconCache: {},
  })
  expect(mockRpc.invocations).toStrictEqual([])
})

test('getFileIcons - all cached', async () => {
  using mockRpc = IconThemeWorker.registerMockRpc({})

  const dirents: readonly ExplorerItem[] = [
    { depth: 0, name: 'a.txt', selected: false, type: DirentType.File, uri: '/a.txt' },
    { depth: 0, name: 'b', selected: false, type: DirentType.Directory, uri: '/b' },
  ]
  const cache: FileIconCache = {
    '/a.txt': 'cached-a',
    '/b': 'cached-b',
  }
  const result = await GetFileIcons.getFileIcons(dirents, cache)
  expect(result).toStrictEqual({
    icons: ['cached-a', 'cached-b'],
    newFileIconCache: cache,
  })
  expect(mockRpc.invocations).toStrictEqual([])
})

test('getFileIcons - none cached', async () => {
  const dirents: readonly ExplorerItem[] = [
    { depth: 0, name: 'a.txt', selected: false, type: DirentType.File, uri: '/a.txt' },
    { depth: 0, name: 'b', selected: false, type: DirentType.Directory, uri: '/b' },
  ]

  using mockRpc = IconThemeWorker.registerMockRpc({
    'IconTheme.getIcons'() {
      return ['file-icon', 'folder-icon']
    },
  })

  const result = await GetFileIcons.getFileIcons(dirents, {})
  expect(result).toStrictEqual({
    icons: ['file-icon', 'folder-icon'],
    newFileIconCache: {
      '/a.txt': 'file-icon',
      '/b': 'folder-icon',
    },
  })
  expect(mockRpc.invocations).toStrictEqual([
    [
      'IconTheme.getIcons',
      [
        { name: 'a.txt', type: 1 },
        { name: 'b', type: 2 },
      ],
    ],
  ])
})

test('getFileIcons - mixed cache', async () => {
  const dirents: readonly ExplorerItem[] = [
    { depth: 0, name: 'a.txt', selected: false, type: DirentType.File, uri: '/a.txt' },
    { depth: 0, name: 'b', selected: false, type: DirentType.Directory, uri: '/b' },
    { depth: 0, name: 'c.txt', selected: false, type: DirentType.File, uri: '/c.txt' },
  ]
  const cache: FileIconCache = {
    '/a.txt': 'cached-a',
  }

  using mockRpc = IconThemeWorker.registerMockRpc({
    'IconTheme.getIcons'() {
      return ['folder-icon', 'file-icon']
    },
  })

  const result = await GetFileIcons.getFileIcons(dirents, cache)
  expect(result).toStrictEqual({
    icons: ['cached-a', 'folder-icon', 'file-icon'],
    newFileIconCache: {
      '/a.txt': 'cached-a',
      '/b': 'folder-icon',
      '/c.txt': 'file-icon',
    },
  })
  expect(mockRpc.invocations).toStrictEqual([
    [
      'IconTheme.getIcons',
      [
        { name: 'b', type: 2 },
        { name: 'c.txt', type: 1 },
      ],
    ],
  ])
})

test('getFileIcons - expanded folder uses expanded request and cache entry', async () => {
  const dirents: readonly ExplorerItem[] = [
    { depth: 0, name: 'packages', selected: false, type: DirentType.Directory, uri: '/packages' },
    { depth: 0, name: 'packages', selected: false, type: DirentType.DirectoryExpanded, uri: '/packages' },
  ]
  const cache: FileIconCache = {
    '/packages': 'folder-packages',
  }

  using mockRpc = IconThemeWorker.registerMockRpc({
    'IconTheme.getIcons'() {
      return ['folder-packages-open']
    },
  })

  const result = await GetFileIcons.getFileIcons(dirents, cache)
  expect(result).toStrictEqual({
    icons: ['folder-packages', 'folder-packages-open'],
    newFileIconCache: {
      '/packages': 'folder-packages',
      '/packages#expanded': 'folder-packages-open',
    },
  })
  expect(mockRpc.invocations).toStrictEqual([['IconTheme.getIcons', [{ expanded: true, name: 'packages', type: 2 }]]])
})
