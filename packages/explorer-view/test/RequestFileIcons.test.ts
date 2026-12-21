import { test, expect } from '@jest/globals'
import { IconThemeWorker } from '@lvce-editor/rpc-registry'
import * as DirentType from '../src/parts/DirentType/DirentType.ts'
import * as RequestFileIcons from '../src/parts/RequestFileIcons/RequestFileIcons.ts'

test('requestFileIcons - empty requests', async () => {
  using mockRpc = IconThemeWorker.registerMockRpc({})

  const result = await RequestFileIcons.requestFileIcons([])
  expect(result).toStrictEqual([])
  expect(mockRpc.invocations).toStrictEqual([])
})

test('requestFileIcons - file icons', async () => {
  const requests = [{ name: 'file.txt', path: '/test/file.txt', type: DirentType.File }]

  using mockRpc = IconThemeWorker.registerMockRpc({
    'IconTheme.getIcons'() {
      return ['file-icon']
    },
  })

  const result = await RequestFileIcons.requestFileIcons(requests)
  expect(result).toStrictEqual(['file-icon'])
  expect(mockRpc.invocations).toStrictEqual([['IconTheme.getIcons', [{ name: 'file.txt', type: 1 }]]])
})

test('requestFileIcons - folder icons', async () => {
  const requests = [{ name: 'folder', path: '/test/folder', type: DirentType.Directory }]

  using mockRpc = IconThemeWorker.registerMockRpc({
    'IconTheme.getIcons'() {
      return ['folder-icon']
    },
  })

  const result = await RequestFileIcons.requestFileIcons(requests)
  expect(result).toStrictEqual(['folder-icon'])
  expect(mockRpc.invocations).toStrictEqual([['IconTheme.getIcons', [{ name: 'folder', type: 2 }]]])
})

test('requestFileIcons - folder symlink icon', async () => {
  const requests = [{ name: 'bin', path: '/bin', type: DirentType.SymLinkFolder }]

  using mockRpc = IconThemeWorker.registerMockRpc({
    'IconTheme.getIcons'() {
      return ['folder-icon']
    },
  })

  const result = await RequestFileIcons.requestFileIcons(requests)
  expect(result).toStrictEqual(['folder-icon'])
  expect(mockRpc.invocations).toStrictEqual([['IconTheme.getIcons', [{ name: 'bin', type: 2 }]]])
})

test('requestFileIcons - file symlink icon', async () => {
  const requests = [{ name: 'file-link', path: '/test/file-link', type: DirentType.SymLinkFile }]

  using mockRpc = IconThemeWorker.registerMockRpc({
    'IconTheme.getIcons'() {
      return ['file-icon']
    },
  })

  const result = await RequestFileIcons.requestFileIcons(requests)
  expect(result).toStrictEqual(['file-icon'])
  expect(mockRpc.invocations).toStrictEqual([['IconTheme.getIcons', [{ name: 'file-link', type: 1 }]]])
})

test('requestFileIcons - expanded folder icons', async () => {
  const requests = [{ expanded: true, name: 'folder', path: '/test/folder', type: DirentType.DirectoryExpanded }]

  using mockRpc = IconThemeWorker.registerMockRpc({
    'IconTheme.getIcons'() {
      return ['folder-icon-open']
    },
  })

  const result = await RequestFileIcons.requestFileIcons(requests)
  expect(result).toStrictEqual(['folder-icon-open'])
  expect(mockRpc.invocations).toStrictEqual([['IconTheme.getIcons', [{ expanded: true, name: 'folder', type: 2 }]]])
})

test('requestFileIcons - mixed requests', async () => {
  const requests = [
    { name: 'file.txt', path: '/test/file.txt', type: DirentType.File },
    { name: 'folder', path: '/test/folder', type: DirentType.Directory },
  ]

  using mockRpc = IconThemeWorker.registerMockRpc({
    'IconTheme.getIcons'() {
      return ['file-icon', 'folder-icon']
    },
  })

  const result = await RequestFileIcons.requestFileIcons(requests)
  expect(result).toStrictEqual(['file-icon', 'folder-icon'])
  expect(mockRpc.invocations).toStrictEqual([
    [
      'IconTheme.getIcons',
      [
        { name: 'file.txt', type: 1 },
        { name: 'folder', type: 2 },
      ],
    ],
  ])
})
