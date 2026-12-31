import { expect, jest, test } from '@jest/globals'
import { DialogWorker, RendererWorker } from '@lvce-editor/rpc-registry'
import { createDefaultState } from '../src/parts/CreateDefaultState/CreateDefaultState.ts'
import * as DirentType from '../src/parts/DirentType/DirentType.ts'
import { handleInternalDrop } from '../src/parts/HandleInternalDrop/HandleInternalDrop.ts'

test('moves a workspace file into a folder and expands the target', async () => {
  let moved = false
  using mockRpc = RendererWorker.registerMockRpc({
    'FileSystem.readDirWithFileTypes'(path: string) {
      if (path === '/workspace') {
        return [{ name: 'src', type: DirentType.Directory }, ...(moved ? [] : [{ name: 'Main.elm', type: DirentType.File }])]
      }
      if (path === '/workspace/src') {
        return moved ? [{ name: 'Main.elm', type: DirentType.File }] : []
      }
      return []
    },
    'FileSystem.rename'() {
      moved = true
    },
  })
  const state = {
    ...createDefaultState(),
    dropTargets: [0],
    items: [
      { depth: 1, name: 'src', selected: false, type: DirentType.Directory, uri: '/workspace/src' },
      { depth: 1, name: 'Main.elm', selected: false, type: DirentType.File, uri: '/workspace/Main.elm' },
    ],
    root: '/workspace',
  }

  const result = await handleInternalDrop(state, ['/workspace/Main.elm'], 0)

  expect(result.dropTargets).toStrictEqual([])
  expect(result.items).toStrictEqual([
    expect.objectContaining({ name: 'src', type: DirentType.DirectoryExpanded, uri: '/workspace/src' }),
    expect.objectContaining({ name: 'Main.elm', type: DirentType.File, uri: '/workspace/src/Main.elm' }),
  ])
  expect(mockRpc.invocations).toContainEqual(['FileSystem.rename', '/workspace/Main.elm', '/workspace/src/Main.elm'])
})

test('does not move a file when it is already in the target folder', async () => {
  const state = {
    ...createDefaultState(),
    dropTargets: [0],
    items: [
      { depth: 1, name: 'src', selected: false, type: DirentType.DirectoryExpanded, uri: '/workspace/src' },
      { depth: 2, name: 'Main.elm', selected: false, type: DirentType.File, uri: '/workspace/src/Main.elm' },
    ],
    root: '/workspace',
  }

  const result = await handleInternalDrop(state, ['/workspace/src/Main.elm'], 0)

  expect(result).toStrictEqual({ ...state, dropTargets: [] })
})

test('rejects moving a folder into its descendant before changing the file system', async () => {
  const state = {
    ...createDefaultState(),
    items: [
      { depth: 1, name: 'folder', selected: false, type: DirentType.DirectoryExpanded, uri: '/workspace/folder' },
      { depth: 2, name: 'child', selected: false, type: DirentType.Directory, uri: '/workspace/folder/child' },
    ],
    root: '/workspace',
  }

  await expect(handleInternalDrop(state, ['/workspace/folder'], 1)).rejects.toThrow('Cannot move folder folder into a subfolder of itself')
})

test('rejects a visible destination collision before changing the file system', async () => {
  const state = {
    ...createDefaultState(),
    items: [
      { depth: 1, name: 'src', selected: false, type: DirentType.DirectoryExpanded, uri: '/workspace/src' },
      { depth: 2, name: 'Main.elm', selected: false, type: DirentType.File, uri: '/workspace/src/Main.elm' },
      { depth: 1, name: 'Main.elm', selected: false, type: DirentType.File, uri: '/workspace/Main.elm' },
    ],
    root: '/workspace',
  }

  await expect(handleInternalDrop(state, ['/workspace/Main.elm'], 0)).rejects.toThrow(
    'A file or folder **Main.elm** already exists at this location. Please choose a different name.',
  )
})

test('rejects a collision with a file in a collapsed folder', async () => {
  using mockRpc = RendererWorker.registerMockRpc({
    'FileSystem.readDirWithFileTypes'() {
      return [{ name: 'Main.elm', type: DirentType.File }]
    },
  })
  const state = {
    ...createDefaultState(),
    items: [
      { depth: 1, name: 'src', selected: false, type: DirentType.Directory, uri: '/workspace/src' },
      { depth: 1, name: 'Main.elm', selected: false, type: DirentType.File, uri: '/workspace/Main.elm' },
    ],
    root: '/workspace',
  }

  await expect(handleInternalDrop(state, ['/workspace/Main.elm'], 0)).rejects.toThrow('already exists')
  expect(mockRpc.invocations.some(([method]) => method === 'FileSystem.rename')).toBe(false)
})

test('shows the error and the files that were moved before it', async () => {
  const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {})
  const rootNames = ['a.txt', 'b.txt']
  using _mockRpc = RendererWorker.registerMockRpc({
    'FileSystem.readDirWithFileTypes'(path: string) {
      return path === '/workspace' ? [{ name: 'src', type: DirentType.Directory }, ...rootNames.map((name) => ({ name, type: DirentType.File }))] : []
    },
    'FileSystem.rename'(oldUri: string) {
      if (oldUri === '/workspace/b.txt') {
        throw new Error('connection lost')
      }
      rootNames.shift()
    },
  })
  using dialogRpc = DialogWorker.registerMockRpc({
    'ConfirmPrompt.prompt': () => true,
  })
  const state = {
    ...createDefaultState(),
    dropTargets: [0],
    items: [
      { depth: 1, name: 'src', selected: false, type: DirentType.Directory, uri: '/workspace/src' },
      { depth: 1, name: 'a.txt', selected: false, type: DirentType.File, uri: '/workspace/a.txt' },
      { depth: 1, name: 'b.txt', selected: false, type: DirentType.File, uri: '/workspace/b.txt' },
    ],
    root: '/workspace',
  }

  const result = await handleInternalDrop(state, ['/workspace/a.txt', '/workspace/b.txt'], 0)

  expect(result.items.map((item) => item.name)).toStrictEqual(['src', 'b.txt'])
  expect(result).toMatchObject({ dropTargets: [], movingUris: [] })
  expect(dialogRpc.invocations).toStrictEqual([['ConfirmPrompt.prompt', 'connection lost', undefined]])
  errorSpy.mockRestore()
})
