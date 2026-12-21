import { test, expect } from '@jest/globals'
import { RendererWorker } from '@lvce-editor/rpc-registry'
import * as FileSystem from '../src/parts/FileSystem/FileSystem.ts'

test('readDirWithFileTypes', async () => {
  using mockRpc = RendererWorker.registerMockRpc({
    'FileSystem.readDirWithFileTypes'() {
      return [
        { name: 'file.txt', type: 1 },
        { name: 'folder', type: 2 },
      ]
    },
  })

  const result = await FileSystem.readDirWithFileTypes('/test')
  expect(result).toStrictEqual([
    { name: 'file.txt', type: 1 },
    { name: 'folder', type: 2 },
  ])
  expect(mockRpc.invocations).toStrictEqual([['FileSystem.readDirWithFileTypes', '/test']])
})

test('readFile', async () => {
  using mockRpc = RendererWorker.registerMockRpc({
    'FileSystem.readFile'() {
      return 'content'
    },
  })

  const result = await FileSystem.readFile('/test/file.txt')
  expect(result).toBe('content')
  expect(mockRpc.invocations).toStrictEqual([['FileSystem.readFile', '/test/file.txt']])
})

test('writeFile', async () => {
  using mockRpc = RendererWorker.registerMockRpc({
    'FileSystem.writeFile'() {
      return undefined
    },
  })

  await expect(FileSystem.writeFile('/test/file.txt', 'content')).resolves.toBeUndefined()
  expect(mockRpc.invocations).toStrictEqual([['FileSystem.writeFile', '/test/file.txt', 'content']])
})

test('remove', async () => {
  using mockRpc = RendererWorker.registerMockRpc({
    'FileSystem.remove'() {
      return undefined
    },
  })

  await expect(FileSystem.remove('/test/file.txt')).resolves.toBeUndefined()
  expect(mockRpc.invocations).toStrictEqual([['FileSystem.remove', '/test/file.txt']])
})

test('mkdir', async () => {
  using mockRpc = RendererWorker.registerMockRpc({
    'FileSystem.mkdir'() {
      return undefined
    },
  })

  await expect(FileSystem.mkdir('/test/newfolder')).resolves.toBeUndefined()
  expect(mockRpc.invocations).toStrictEqual([['FileSystem.mkdir', '/test/newfolder']])
})

test('rename', async () => {
  using mockRpc = RendererWorker.registerMockRpc({
    'FileSystem.rename'() {
      return undefined
    },
  })

  await expect(FileSystem.rename('/test/old.txt', '/test/new.txt')).resolves.toBeUndefined()
  expect(mockRpc.invocations).toStrictEqual([['FileSystem.rename', '/test/old.txt', '/test/new.txt']])
})

test('copy', async () => {
  using mockRpc = RendererWorker.registerMockRpc({
    'FileSystem.copy'() {
      return undefined
    },
  })

  await expect(FileSystem.copy('/test/source.txt', '/test/dest.txt')).resolves.toBeUndefined()
  expect(mockRpc.invocations).toStrictEqual([['FileSystem.copy', '/test/source.txt', '/test/dest.txt']])
})

test('getRealPath', async () => {
  using mockRpc = RendererWorker.registerMockRpc({
    'FileSystem.getRealPath'() {
      return '/real/path'
    },
  })

  const path = await FileSystem.getRealPath('/test/link')
  expect(path).toBe('/real/path')
  expect(mockRpc.invocations).toStrictEqual([['FileSystem.getRealPath', '/test/link']])
})

test('isReadonly', async () => {
  using mockRpc = RendererWorker.registerMockRpc({
    'FileSystem.isReadonly'() {
      return true
    },
  })

  const result = await FileSystem.isReadonly('/test')
  expect(result).toBe(true)
  expect(mockRpc.invocations).toStrictEqual([['FileSystem.isReadonly', '/test']])
})
