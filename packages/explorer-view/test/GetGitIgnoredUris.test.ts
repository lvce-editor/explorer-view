import { expect, test } from '@jest/globals'
import { RendererWorker } from '@lvce-editor/rpc-registry'
import * as DirentType from '../src/parts/DirentType/DirentType.ts'
import { getGitIgnoredUris } from '../src/parts/GetGitIgnoredUris/GetGitIgnoredUris.ts'

test('getGitIgnoredUris reads root gitignore and matches items', async () => {
  using mockRpc = RendererWorker.registerMockRpc({
    'FileSystem.getDirectoryVersion'() {
      return null
    },
    'FileSystem.readDirWithFileTypes'() {
      return [{ name: '.gitignore', type: DirentType.File }]
    },
    'FileSystem.readFile'(path: string) {
      if (path === '/workspace/.gitignore') {
        return '*.log'
      }
      throw new Error('not found')
    },
  })
  const result = await getGitIgnoredUris(
    '/workspace',
    [
      { depth: 1, name: 'debug.log', selected: false, type: DirentType.File, uri: '/workspace/debug.log' },
      { depth: 1, name: 'keep.txt', selected: false, type: DirentType.File, uri: '/workspace/keep.txt' },
    ],
    '/',
    true,
  )
  expect(result).toStrictEqual(['/workspace/debug.log'])
  expect(mockRpc.invocations).toStrictEqual([
    ['FileSystem.getDirectoryVersion', '/workspace'],
    ['FileSystem.readDirWithFileTypes', '/workspace'],
    ['FileSystem.readFile', '/workspace/.gitignore'],
  ])
})

test('getGitIgnoredUris reads nested gitignore files and skips missing ones', async () => {
  using mockRpc = RendererWorker.registerMockRpc({
    'FileSystem.getDirectoryVersion'() {
      return null
    },
    'FileSystem.readDirWithFileTypes'(path: string) {
      return path === '/workspace/packages' ? [] : [{ name: '.gitignore', type: DirentType.File }]
    },
    'FileSystem.readFile'(path: string) {
      if (path === '/workspace/.gitignore') {
        return ''
      }
      if (path === '/workspace/packages/app/.gitignore') {
        return '*.tmp'
      }
      throw new Error('not found')
    },
  })
  const result = await getGitIgnoredUris(
    '/workspace',
    [
      { depth: 1, name: 'packages', selected: false, type: DirentType.DirectoryExpanded, uri: '/workspace/packages' },
      { depth: 2, name: 'app', selected: false, type: DirentType.DirectoryExpanded, uri: '/workspace/packages/app' },
      { depth: 3, name: 'file.tmp', selected: false, type: DirentType.File, uri: '/workspace/packages/app/file.tmp' },
      { depth: 2, name: 'file.tmp', selected: false, type: DirentType.File, uri: '/workspace/packages/file.tmp' },
    ],
    '/',
    true,
  )
  expect(result).toStrictEqual(['/workspace/packages/app/file.tmp'])
  expect(mockRpc.invocations).toStrictEqual([
    ['FileSystem.getDirectoryVersion', '/workspace'],
    ['FileSystem.getDirectoryVersion', '/workspace/packages'],
    ['FileSystem.getDirectoryVersion', '/workspace/packages/app'],
    ['FileSystem.readDirWithFileTypes', '/workspace'],
    ['FileSystem.readDirWithFileTypes', '/workspace/packages'],
    ['FileSystem.readDirWithFileTypes', '/workspace/packages/app'],
    ['FileSystem.readFile', '/workspace/.gitignore'],
    ['FileSystem.readFile', '/workspace/packages/app/.gitignore'],
  ])
})

test('getGitIgnoredUris does not read gitignore files from collapsed folders', async () => {
  using mockRpc = RendererWorker.registerMockRpc({
    'FileSystem.getDirectoryVersion'() {
      return null
    },
    'FileSystem.readDirWithFileTypes'() {
      return [{ name: '.gitignore', type: DirentType.File }]
    },
    'FileSystem.readFile'(path: string) {
      if (path === '/workspace/.gitignore') {
        return 'build/'
      }
      throw new Error('not found')
    },
  })
  const result = await getGitIgnoredUris(
    '/workspace',
    [
      { depth: 1, name: 'packages', selected: false, type: DirentType.Directory, uri: '/workspace/packages' },
      { depth: 1, name: 'build', selected: false, type: DirentType.Directory, uri: '/workspace/build' },
    ],
    '/',
    true,
  )
  expect(result).toStrictEqual(['/workspace/build'])
  expect(mockRpc.invocations).toStrictEqual([
    ['FileSystem.getDirectoryVersion', '/workspace'],
    ['FileSystem.readDirWithFileTypes', '/workspace'],
    ['FileSystem.readFile', '/workspace/.gitignore'],
  ])
})

test('getGitIgnoredUris returns empty when disabled', async () => {
  using mockRpc = RendererWorker.registerMockRpc({
    'FileSystem.readFile'() {
      throw new Error('should not be called')
    },
  })
  const result = await getGitIgnoredUris(
    '/workspace',
    [{ depth: 1, name: 'debug.log', selected: false, type: DirentType.File, uri: '/workspace/debug.log' }],
    '/',
    false,
  )
  expect(result).toStrictEqual([])
  expect(mockRpc.invocations).toStrictEqual([])
})
