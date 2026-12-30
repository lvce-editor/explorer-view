import { afterEach, expect, test } from '@jest/globals'
import { DragAndDropWorker, ExtensionManagementWorker, IconThemeWorker, RendererWorker } from '@lvce-editor/rpc-registry'
import type { ExplorerState } from '../src/parts/ExplorerState/ExplorerState.ts'
import { createDefaultState } from '../src/parts/CreateDefaultState/CreateDefaultState.ts'
import * as DirentType from '../src/parts/DirentType/DirentType.ts'
import * as ExplorerStates from '../src/parts/ExplorerStates/ExplorerStates.ts'
import { handleDragOverIndex } from '../src/parts/HandleDragOverIndex/HandleDragOverIndex.ts'
import { handleDragStart } from '../src/parts/HandleDragStart/HandleDragStart.ts'
import { handleDrop } from '../src/parts/HandleDrop/HandleDrop.ts'
import { handleMoveStart } from '../src/parts/HandleMoveStart/HandleMoveStart.ts'
import { handleWorkspaceRefresh } from '../src/parts/HandleWorkspaceRefresh/HandleWorkspaceRefresh.ts'
import * as PlatformType from '../src/parts/PlatformType/PlatformType.ts'

const iconCommands = {
  'IconTheme.getIcons': (requests: readonly unknown[]): readonly string[] => requests.map(() => ''),
}

afterEach(() => {
  ExplorerStates.clear()
})

const createState = (): ExplorerState => ({
  ...createDefaultState(),
  dropTargets: [2],
  expandedPaths: ['/blog/site', '/blog/site/posts'],
  height: 200,
  itemHeight: 20,
  items: [
    { depth: 1, name: 'drafts', selected: false, type: DirentType.Directory, uri: '/blog/drafts' },
    { depth: 1, name: 'site', selected: false, type: DirentType.DirectoryExpanded, uri: '/blog/site' },
    { depth: 2, name: 'posts', selected: false, type: DirentType.DirectoryExpanded, uri: '/blog/site/posts' },
  ],
  nativeDragUris: ['/blog/drafts'],
  platform: PlatformType.Electron,
  root: '/blog',
})

const createDisk = (): { readonly readDir: (uri: string) => readonly unknown[]; readonly rename: () => void } => {
  let moved = false
  const drafts = { name: 'drafts', type: DirentType.Directory }
  return {
    readDir(uri: string): readonly unknown[] {
      switch (uri) {
        case '/blog':
          return [...(moved ? [] : [drafts]), { name: 'site', type: DirentType.Directory }]
        case '/blog/site':
          return [{ name: 'posts', type: DirentType.Directory }]
        case '/blog/site/posts':
          return moved ? [drafts] : []
        default:
          return []
      }
    },
    rename(): void {
      moved = true
    },
  }
}

const droppedDrafts = {
  files: [{ handle: { kind: 'directory', name: 'drafts' }, kind: 'directory', name: 'drafts', path: '/blog/drafts', uri: 'file:///blog/drafts' }],
  strings: [],
  uris: ['file:///blog/drafts'],
}

test('shows a dropped folder as moving while extensions compute edits', async () => {
  const uid = 9301
  const disk = createDisk()
  const moveStart = ExplorerStates.wrapListItemCommandImmediate(handleMoveStart)
  const drop = ExplorerStates.wrapListItemCommand(handleDrop)
  const providerCalled = Promise.withResolvers<void>()
  const edits = Promise.withResolvers<readonly unknown[]>()
  using _iconRpc = IconThemeWorker.registerMockRpc(iconCommands)
  using _dragRpc = DragAndDropWorker.registerMockRpc({ 'DragAndDrop.getDroppedItemsByDropId': () => droppedDrafts })
  using rendererRpc = RendererWorker.registerMockRpc({
    'FileSystem.readDirWithFileTypes': disk.readDir,
    'FileSystem.rename': disk.rename,
    'GetActiveEditor.getOpenEditorUris': () => [],
    'Viewlet.executeViewletCommand': (id: number, _command: string, uris: readonly string[]) => moveStart(id, uris),
  })
  using _extensionRpc = ExtensionManagementWorker.registerMockRpc({
    'Extensions.executeFileRenameProviders'() {
      providerCalled.resolve()
      return edits.promise
    },
  })
  const state = { ...createState(), uid }
  ExplorerStates.set(uid, state, state)

  const dropping = drop(uid, 0, 45, 1)
  await providerCalled.promise

  const { newState: pending } = ExplorerStates.get(uid)
  expect(pending.dropTargets).toStrictEqual([])
  expect(pending.visibleExplorerItems.map(({ className, isCut, name }) => [name, isCut, className.includes('DropTarget')])).toStrictEqual([
    ['drafts', true, false],
    ['site', false, false],
    ['posts', false, false],
  ])
  expect(rendererRpc.invocations.some(([method]) => method === 'FileSystem.rename')).toBe(false)

  edits.resolve([])
  await dropping

  const { newState: finished } = ExplorerStates.get(uid)
  expect(rendererRpc.invocations).toContainEqual(['FileSystem.rename', '/blog/drafts', '/blog/site/posts/drafts'])
  expect(finished.movingUris).toStrictEqual([])
  expect(finished.visibleExplorerItems.map(({ isCut, uri }) => [uri, isCut])).toStrictEqual([
    ['/blog/site', false],
    ['/blog/site/posts', false],
    ['/blog/site/posts/drafts', false],
  ])
})

test('a refresh that started before a drag keeps the drag state', async () => {
  const uid = 9302
  const read = Promise.withResolvers<void>()
  const disk = createDisk()
  using _iconRpc = IconThemeWorker.registerMockRpc(iconCommands)
  using _rendererRpc = RendererWorker.registerMockRpc({
    'ElectronWindow.startDrag'() {},
    async 'FileSystem.readDirWithFileTypes'(uri: string) {
      await read.promise
      return disk.readDir(uri)
    },
  })
  const state = { ...createState(), dropTargets: [], isPointerDown: true, nativeDragUris: [], pointerDownIndex: 0, uid }
  ExplorerStates.set(uid, state, state)

  const refreshing = ExplorerStates.wrapListItemCommandImmediate(handleWorkspaceRefresh)(uid)
  await ExplorerStates.wrapListItemCommand(handleDragStart)(uid)
  await ExplorerStates.wrapListItemCommand(handleDragOverIndex)(uid, 2)
  read.resolve()
  await refreshing

  const { newState } = ExplorerStates.get(uid)
  expect(newState.nativeDragUris).toStrictEqual(['/blog/drafts'])
  expect(newState.dropTargets).toStrictEqual([2])
  expect(newState.pointerDownIndex).toBe(-1)
})
