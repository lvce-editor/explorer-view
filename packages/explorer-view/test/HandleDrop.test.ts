import { expect, jest, test } from '@jest/globals'
import { DialogWorker, DragAndDropWorker, RendererWorker } from '@lvce-editor/rpc-registry'
import { createDefaultState } from '../src/parts/CreateDefaultState/CreateDefaultState.ts'
import * as DirentType from '../src/parts/DirentType/DirentType.ts'
import { handleDrop } from '../src/parts/HandleDrop/HandleDrop.ts'
import * as PlatformType from '../src/parts/PlatformType/PlatformType.ts'

test('handleDrop - successful drop', async () => {
  using dragRpc = DragAndDropWorker.registerMockRpc({
    'DragAndDrop.getDroppedItemsByDropId'() {
      return { files: [], strings: [], uris: [] }
    },
  })
  using mockRpc = RendererWorker.registerMockRpc({
    'FileSystem.readDirWithFileTypes'() {
      return []
    },
    'IconTheme.getIcons'() {
      return ['']
    },
  })

  const state = {
    ...createDefaultState(),
    dropTargets: [-1],
  }

  const result = await handleDrop(state, 0, 0, 1)
  expect(result).toBeDefined()
  expect(result.dropTargets).toStrictEqual([])
  expect(dragRpc.invocations.filter(([method]) => method !== 'FileSystem.getDirectoryVersion')).toStrictEqual([
    ['DragAndDrop.getDroppedItemsByDropId', 1, false],
  ])
  expect(mockRpc.invocations.filter(([method]) => method !== 'FileSystem.getDirectoryVersion')).toStrictEqual([
    ['FileSystem.readDirWithFileTypes', '/'],
  ])
})

test('handleDrop - discards an opt-in drop for a readonly workspace', async () => {
  using dragRpc = DragAndDropWorker.registerMockRpc({
    'DragAndDrop.discardDrop'() {},
  })
  const state = {
    ...createDefaultState(),
    dropTargets: [0],
    isReadonly: true,
    root: '/workspace',
  }

  await expect(handleDrop(state, 0, 0, 21)).resolves.toStrictEqual({ ...state, dropTargets: [] })
  expect(dragRpc.invocations.filter(([method]) => method !== 'FileSystem.getDirectoryVersion')).toStrictEqual([['DragAndDrop.discardDrop', 21]])
})

test('handleDrop - error case', async () => {
  const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {})
  using dragRpc = DragAndDropWorker.registerMockRpc({
    'DragAndDrop.getDroppedItemsByDropId'() {
      throw new Error('test error')
    },
  })

  const state = {
    ...createDefaultState(),
    dropTargets: [0],
    root: '',
  }

  await expect(handleDrop(state, 0, 0, 1)).resolves.toStrictEqual({ ...state, dropTargets: [] })
  expect(errorSpy).toHaveBeenCalledWith(new Error('Failed to drop files: test error'))
  errorSpy.mockRestore()
  expect(dragRpc.invocations.filter(([method]) => method !== 'FileSystem.getDirectoryVersion')).toStrictEqual([
    ['DragAndDrop.getDroppedItemsByDropId', 1, false],
  ])
})

test('handleDrop - moves an internal Explorer file into the drop target folder', async () => {
  let moved = false
  using dragRpc = DragAndDropWorker.registerMockRpc({
    'DragAndDrop.getDroppedItemsByDropId'() {
      return { files: [], strings: [], uris: ['file:///workspace/Main.elm'] }
    },
  })
  using mockRpc = RendererWorker.registerMockRpc({
    'FileSystem.readDirWithFileTypes'(path: string) {
      if (path === '/workspace') {
        return [{ name: 'src', type: DirentType.Directory }, ...(moved ? [] : [{ name: 'Main.elm', type: DirentType.File }])]
      }
      return moved ? [{ name: 'Main.elm', type: DirentType.File }] : []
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

  const result = await handleDrop(state, 0, 0, 1)

  expect(result.items.map((item) => item.uri)).toStrictEqual(['/workspace/src', '/workspace/src/Main.elm'])
  expect(dragRpc.invocations.filter(([method]) => method !== 'FileSystem.getDirectoryVersion')).toStrictEqual([
    ['DragAndDrop.getDroppedItemsByDropId', 1, false],
  ])
  expect(mockRpc.invocations).toContainEqual(['FileSystem.rename', '/workspace/Main.elm', '/workspace/src/Main.elm'])
})

test('handleDrop - wraps internal move failures', async () => {
  const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {})
  const workspaceDirents = [
    { name: 'src', type: DirentType.Directory },
    { name: 'Main.elm', type: DirentType.File },
  ]
  using _dragRpc = DragAndDropWorker.registerMockRpc({
    'DragAndDrop.getDroppedItemsByDropId'() {
      return { files: [], strings: [], uris: ['file:///workspace/Main.elm'] }
    },
  })
  using _mockRpc = RendererWorker.registerMockRpc({
    'FileSystem.readDirWithFileTypes'(path: string) {
      return path === '/workspace' ? workspaceDirents : []
    },
    'FileSystem.rename'() {
      throw new Error('permission denied')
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
      { depth: 1, name: 'Main.elm', selected: false, type: DirentType.File, uri: '/workspace/Main.elm' },
    ],
    root: '/workspace',
  }

  const result = await handleDrop(state, 0, 0, 1)
  expect(result).toMatchObject({ dropTargets: [], movingUris: [] })
  expect(result.items.map((item) => item.uri)).toStrictEqual(['/workspace/src', '/workspace/Main.elm'])
  expect(errorSpy).toHaveBeenCalledWith(new Error('Failed to drop files: permission denied'))
  expect(dialogRpc.invocations).toStrictEqual([['ConfirmPrompt.prompt', 'permission denied', undefined]])
  errorSpy.mockRestore()
})

test('handleDrop - moves files of an explorer native drag instead of copying them', async () => {
  let moved = false
  using _dragRpc = DragAndDropWorker.registerMockRpc({
    'DragAndDrop.getDroppedItemsByDropId'() {
      return {
        files: [{ kind: 'file', name: 'Main.elm', path: '/workspace/Main.elm' }],
        strings: [],
        uris: ['file:///workspace/Main.elm'],
      }
    },
  })
  using mockRpc = RendererWorker.registerMockRpc({
    'FileSystem.readDirWithFileTypes'(path: string) {
      if (path === '/workspace') {
        return [{ name: 'src', type: DirentType.Directory }, ...(moved ? [] : [{ name: 'Main.elm', type: DirentType.File }])]
      }
      return moved ? [{ name: 'Main.elm', type: DirentType.File }] : []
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
    nativeDragUris: ['/workspace/Main.elm'],
    platform: PlatformType.Electron,
    root: '/workspace',
  }

  const result = await handleDrop(state, 0, 0, 1)

  expect(result.items.map((item) => item.uri)).toStrictEqual(['/workspace/src', '/workspace/src/Main.elm'])
  expect(result.nativeDragUris).toStrictEqual([])
  expect(result.dropTargets).toStrictEqual([])
  expect(mockRpc.invocations).toContainEqual(['FileSystem.rename', '/workspace/Main.elm', '/workspace/src/Main.elm'])
})

test('handleDrop - keeps copying external files that do not match the explorer native drag', async () => {
  using _dragRpc = DragAndDropWorker.registerMockRpc({
    'DragAndDrop.getDroppedItemsByDropId'() {
      return {
        files: [{ kind: 'file', name: 'Other.elm', path: '/home/user/Other.elm' }],
        strings: [],
        uris: ['file:///home/user/Other.elm'],
      }
    },
  })
  using mockRpc = RendererWorker.registerMockRpc({
    'FileSystem.copy'() {},
    'FileSystem.readDirWithFileTypes'() {
      return []
    },
    'IconTheme.getIcons'() {
      return ['']
    },
  })
  const state = {
    ...createDefaultState(),
    dropTargets: [-1],
    items: [{ depth: 1, name: 'Main.elm', selected: false, type: DirentType.File, uri: '/workspace/Main.elm' }],
    nativeDragUris: ['/workspace/Main.elm'],
    platform: PlatformType.Electron,
    root: '/workspace',
  }

  const result = await handleDrop(state, 0, 1000, 1)

  expect(result.nativeDragUris).toStrictEqual([])
  expect(mockRpc.invocations.map(([method]) => method)).not.toContain('FileSystem.rename')
})

test('handleDrop - moves files of an explorer native drag with file uris', async () => {
  let moved = false
  using _dragRpc = DragAndDropWorker.registerMockRpc({
    'DragAndDrop.getDroppedItemsByDropId'() {
      return {
        files: [{ kind: 'file', name: 'Main.elm', path: '/workspace/Main.elm' }],
        strings: [],
        uris: [],
      }
    },
  })
  using mockRpc = RendererWorker.registerMockRpc({
    'FileSystem.readDirWithFileTypes'(uri: string) {
      if (uri === 'file:///workspace') {
        return [{ name: 'src', type: DirentType.Directory }, ...(moved ? [] : [{ name: 'Main.elm', type: DirentType.File }])]
      }
      return moved ? [{ name: 'Main.elm', type: DirentType.File }] : []
    },
    'FileSystem.rename'() {
      moved = true
    },
  })
  const state = {
    ...createDefaultState(),
    dropTargets: [0],
    items: [
      { depth: 1, name: 'src', selected: false, type: DirentType.Directory, uri: 'file:///workspace/src' },
      { depth: 1, name: 'Main.elm', selected: false, type: DirentType.File, uri: 'file:///workspace/Main.elm' },
    ],
    nativeDragUris: ['file:///workspace/Main.elm'],
    platform: PlatformType.Electron,
    root: 'file:///workspace',
  }

  const result = await handleDrop(state, 0, 0, 1)

  expect(result.nativeDragUris).toStrictEqual([])
  expect(mockRpc.invocations).toContainEqual(['FileSystem.rename', 'file:///workspace/Main.elm', 'file:///workspace/src/Main.elm'])
})
