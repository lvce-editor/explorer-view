import { expect, jest, test } from '@jest/globals'
import { RendererWorker } from '@lvce-editor/rpc-registry'
import type { ExplorerItem } from '../src/parts/ExplorerItem/ExplorerItem.ts'
import { createDefaultState } from '../src/parts/CreateDefaultState/CreateDefaultState.ts'
import * as DirentType from '../src/parts/DirentType/DirentType.ts'
import { handleDragStart } from '../src/parts/HandleDragStart/HandleDragStart.ts'
import * as PlatformType from '../src/parts/PlatformType/PlatformType.ts'

const createItem = (uri: string, selected = false): ExplorerItem => ({
  depth: 1,
  name: uri,
  posInSet: 1,
  selected,
  setSize: 1,
  type: DirentType.File,
  uri,
})

test('starts a native drag with the focused and selected local files', () => {
  using rpc = RendererWorker.registerMockRpc({ 'ElectronWindow.startDrag'() {} })
  const state = {
    ...createDefaultState(),
    focusedIndex: 1,
    isPointerDown: true,
    items: [createItem('/workspace/a.txt', true), createItem('/workspace/b.txt')],
    platform: PlatformType.Electron,
    pointerDownIndex: 1,
    root: '/workspace',
  }
  expect(handleDragStart(state)).toStrictEqual({
    ...state,
    isPointerDown: false,
    nativeDragUris: ['/workspace/a.txt', '/workspace/b.txt'],
    pointerDownIndex: -1,
  })
  expect(rpc.invocations).toStrictEqual([['ElectronWindow.startDrag', ['/workspace/a.txt', '/workspace/b.txt']]])
})

test('converts file uris of the dragged items to file system paths', () => {
  using rpc = RendererWorker.registerMockRpc({ 'ElectronWindow.startDrag'() {} })
  const state = {
    ...createDefaultState(),
    focusedIndex: 0,
    items: [createItem('file:///workspace/my%20file.txt', true)],
    platform: PlatformType.Electron,
    pointerDownIndex: 0,
    root: 'file:///workspace',
  }
  expect(handleDragStart(state).nativeDragUris).toStrictEqual(['file:///workspace/my%20file.txt'])
  expect(rpc.invocations).toStrictEqual([['ElectronWindow.startDrag', ['/workspace/my file.txt']]])
})

test('dragging an unselected item excludes the old selection', () => {
  using rpc = RendererWorker.registerMockRpc({ 'ElectronWindow.startDrag'() {} })
  const state = {
    ...createDefaultState(),
    focusedIndex: 0,
    items: [createItem('C:\\workspace\\a.txt', true), createItem('C:\\workspace\\b.txt')],
    platform: PlatformType.Electron,
    pointerDownIndex: 1,
    root: 'C:\\workspace',
  }
  expect(handleDragStart(state).nativeDragUris).toStrictEqual(['C:\\workspace\\b.txt'])
  expect(rpc.invocations).toStrictEqual([['ElectronWindow.startDrag', ['C:\\workspace\\b.txt']]])
})

test('does not wait for the native drag session to finish', () => {
  using _rpc = RendererWorker.registerMockRpc({
    'ElectronWindow.startDrag'() {
      return new Promise(() => {})
    },
  })
  const state = {
    ...createDefaultState(),
    focusedIndex: 0,
    items: [createItem('/workspace/a.txt', true)],
    platform: PlatformType.Electron,
    pointerDownIndex: 0,
    root: '/workspace',
  }
  expect(handleDragStart(state).nativeDragUris).toStrictEqual(['/workspace/a.txt'])
})

test('logs a failed native drag request', async () => {
  const { promise: logged, resolve: resolveLogged } = Promise.withResolvers<void>()
  const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {
    resolveLogged()
  })
  using _rpc = RendererWorker.registerMockRpc({
    'ElectronWindow.startDrag'() {
      throw new Error('drag failed')
    },
  })
  const state = {
    ...createDefaultState(),
    focusedIndex: 0,
    items: [createItem('/workspace/a.txt', true)],
    platform: PlatformType.Electron,
    pointerDownIndex: 0,
    root: '/workspace',
  }
  handleDragStart(state)
  await logged
  expect(errorSpy).toHaveBeenCalledWith(new Error('Failed to start native drag: drag failed'))
  errorSpy.mockRestore()
})

test.each([
  { platform: 1, root: '/workspace', uris: ['/workspace/a.txt'] },
  { platform: PlatformType.Electron, root: '/workspace', uris: [] },
  { platform: PlatformType.Electron, root: 'memfs:///workspace', uris: ['memfs:///workspace/a.txt'] },
  { platform: PlatformType.Electron, root: 'remote-ssh://host/workspace', uris: ['remote-ssh://host/workspace/a.txt'] },
])('keeps HTML dragging for unsupported sources: %j', ({ platform, root, uris }) => {
  using rpc = RendererWorker.registerMockRpc({})
  const state = {
    ...createDefaultState(),
    focusedIndex: 0,
    items: uris.map((uri) => createItem(uri, true)),
    platform,
    pointerDownIndex: 0,
    root,
  }
  expect(handleDragStart(state)).toBe(state)
  expect(rpc.invocations).toStrictEqual([])
})
