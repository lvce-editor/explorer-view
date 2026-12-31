import { expect, test } from '@jest/globals'
import { RendererWorker } from '@lvce-editor/rpc-registry'
import type { ExplorerState } from '../src/parts/ExplorerState/ExplorerState.ts'
import { createDefaultState } from '../src/parts/CreateDefaultState/CreateDefaultState.ts'
import { Directory, DirectoryExpanded, File } from '../src/parts/DirentType/DirentType.ts'
import { loadContent } from '../src/parts/LoadContent/LoadContent.ts'

// getSettings reads its preferences with one Preferences.getMany request; answer it through the Preferences.get handler.
const withPreferencesGetMany = <T extends Readonly<Record<string, (...args: any[]) => unknown>>>(
  commands: T,
): T & { readonly 'Preferences.getMany': (keys: readonly string[]) => unknown[] } => ({
  ...commands,
  'Preferences.getMany'(keys: readonly string[]): unknown[] {
    const get = commands['Preferences.get']
    return keys.map((key) => (get ? get(key) : undefined))
  },
})

test.each(['', undefined])('loadContent keeps empty workspace %p writable', async (workspaceUri) => {
  using mockRpc = RendererWorker.registerMockRpc(
    withPreferencesGetMany({
      'FileSystem.isReadonly'() {
        return true
      },
      'FileSystem.readDirWithFileTypes'() {
        return []
      },
      'Preferences.get'() {
        return false
      },
      'Workspace.getUri'() {
        return workspaceUri
      },
    }),
  )

  const result = await loadContent(createDefaultState(), undefined)

  expect(result.isReadonly).toBe(false)
  expect(result.root).toBe('')
  expect(result.hasError).toBe(false)
  expect(mockRpc.invocations).not.toContainEqual(['FileSystem.isReadonly', ''])
})

test('loadContent applies files.exclude before computing aria metadata', async () => {
  using mockRpc = RendererWorker.registerMockRpc(
    withPreferencesGetMany({
      'FileSystem.isReadonly'() {
        return false
      },
      'FileSystem.readDirWithFileTypes'() {
        return [
          { name: '.git', type: Directory },
          { name: 'a.txt', type: File },
          { name: 'b.tmp', type: File },
          { name: 'c.txt', type: File },
        ]
      },
      'Preferences.get'(key: string) {
        return key === 'files.exclude' ? { '**/.git': true, '**/*.tmp': true } : false
      },
      'Workspace.getUri'() {
        return 'file:///workspace'
      },
    }),
  )

  const result = await loadContent(createDefaultState(), undefined)

  expect(result.excluded).toStrictEqual(['**/.git', '**/*.tmp'])
  expect(result.pathSeparator).toBe('/')
  expect(result.items).toStrictEqual([
    { depth: 1, name: 'a.txt', posInSet: 1, setSize: 2, type: File, uri: 'file:///workspace/a.txt' },
    { depth: 1, name: 'c.txt', posInSet: 2, setSize: 2, type: File, uri: 'file:///workspace/c.txt' },
  ])
  expect(mockRpc.invocations).toContainEqual([
    'Preferences.getMany',
    [
      'explorer.useChevrons',
      'explorer.confirmDelete',
      'explorer.confirmPaste',
      'files.exclude',
      'explorer.gitIgnoreDecorations',
      'explorer.preserveExpandState',
      'explorer.sourceControlDecorations',
      'accessibility.enabled',
    ],
  ])
})

test('loadContent clamps restored deltaY to 0 when content is shorter after reload', async () => {
  using mockRpc = RendererWorker.registerMockRpc(
    withPreferencesGetMany({
      'FileSystem.isReadonly'() {
        return false
      },
      'FileSystem.readDirWithFileTypes'() {
        return [
          { name: 'folder1', type: Directory },
          { name: 'folder2', type: Directory },
        ]
      },
      'Preferences.get'() {
        return false
      },
      'Workspace.getUri'() {
        return 'file:///workspace'
      },
    }),
  )
  const state: ExplorerState = createDefaultState()

  const result = await loadContent(state, {
    deltaY: 4800,
    expandedPaths: [],
    minLineY: 240,
    root: 'file:///workspace',
  })

  expect({
    deltaY: result.deltaY,
    items: result.items,
    minLineY: result.minLineY,
  }).toStrictEqual({
    deltaY: 0,
    items: [
      {
        depth: 1,
        name: 'folder1',
        posInSet: 1,
        setSize: 2,
        type: Directory,
        uri: 'file:///workspace/folder1',
      },
      {
        depth: 1,
        name: 'folder2',
        posInSet: 2,
        setSize: 2,
        type: Directory,
        uri: 'file:///workspace/folder2',
      },
    ],
    minLineY: 0,
  })
  expect(mockRpc.invocations.filter(([method]) => method !== 'FileSystem.getDirectoryVersion')).toStrictEqual([
    [
      'Preferences.getMany',
      [
        'explorer.useChevrons',
        'explorer.confirmDelete',
        'explorer.confirmPaste',
        'files.exclude',
        'explorer.gitIgnoreDecorations',
        'explorer.preserveExpandState',
        'explorer.sourceControlDecorations',
        'accessibility.enabled',
      ],
    ],
    ['Workspace.getUri'],
    ['FileSystem.isReadonly', 'file:///workspace'],
    ['FileSystem.readDirWithFileTypes', 'file:///workspace'],
  ])
})

test('loadContent clamps restored deltaY to maxDeltaY when content is still scrollable', async () => {
  using mockRpc = RendererWorker.registerMockRpc(
    withPreferencesGetMany({
      'FileSystem.isReadonly'() {
        return true
      },
      'FileSystem.readDirWithFileTypes'() {
        return [
          { name: 'file1', type: File },
          { name: 'file2', type: File },
          { name: 'file3', type: File },
          { name: 'file4', type: File },
          { name: 'file5', type: File },
          { name: 'file6', type: File },
          { name: 'file7', type: File },
          { name: 'file8', type: File },
        ]
      },
      'Preferences.get'() {
        return false
      },
      'Workspace.getUri'() {
        return 'file:///workspace'
      },
    }),
  )
  const state: ExplorerState = createDefaultState()

  const result = await loadContent(state, {
    deltaY: 4800,
    expandedPaths: [],
    minLineY: 240,
    root: 'file:///workspace',
  })

  expect({
    deltaY: result.deltaY,
    isReadonly: result.isReadonly,
    items: result.items,
    minLineY: result.minLineY,
  }).toStrictEqual({
    deltaY: 60,
    isReadonly: true,
    items: [
      { depth: 1, name: 'file1', posInSet: 1, setSize: 8, type: File, uri: 'file:///workspace/file1' },
      { depth: 1, name: 'file2', posInSet: 2, setSize: 8, type: File, uri: 'file:///workspace/file2' },
      { depth: 1, name: 'file3', posInSet: 3, setSize: 8, type: File, uri: 'file:///workspace/file3' },
      { depth: 1, name: 'file4', posInSet: 4, setSize: 8, type: File, uri: 'file:///workspace/file4' },
      { depth: 1, name: 'file5', posInSet: 5, setSize: 8, type: File, uri: 'file:///workspace/file5' },
      { depth: 1, name: 'file6', posInSet: 6, setSize: 8, type: File, uri: 'file:///workspace/file6' },
      { depth: 1, name: 'file7', posInSet: 7, setSize: 8, type: File, uri: 'file:///workspace/file7' },
      { depth: 1, name: 'file8', posInSet: 8, setSize: 8, type: File, uri: 'file:///workspace/file8' },
    ],
    minLineY: 3,
  })
  expect(mockRpc.invocations.filter(([method]) => method !== 'FileSystem.getDirectoryVersion')).toStrictEqual([
    [
      'Preferences.getMany',
      [
        'explorer.useChevrons',
        'explorer.confirmDelete',
        'explorer.confirmPaste',
        'files.exclude',
        'explorer.gitIgnoreDecorations',
        'explorer.preserveExpandState',
        'explorer.sourceControlDecorations',
        'accessibility.enabled',
      ],
    ],
    ['Workspace.getUri'],
    ['FileSystem.isReadonly', 'file:///workspace'],
    ['FileSystem.readDirWithFileTypes', 'file:///workspace'],
  ])
})

test('loadContent reapplies the current workspace expand state when rebuilding without saved state', async () => {
  using mockRpc = RendererWorker.registerMockRpc(
    withPreferencesGetMany({
      'FileSystem.isReadonly'() {
        return false
      },
      'FileSystem.readDirWithFileTypes'(path: string) {
        if (path === 'file:///workspace') {
          return [{ name: 'outer', type: Directory }]
        }
        if (path === 'file:///workspace/outer') {
          return [{ name: 'inner', type: Directory }]
        }
        if (path === 'file:///workspace/outer/inner') {
          return [{ name: 'file.txt', type: File }]
        }
        return []
      },
      'Preferences.get'(key: string) {
        return key === 'explorer.preserveExpandState'
      },
      'Workspace.getUri'() {
        return 'file:///workspace'
      },
    }),
  )
  const state: ExplorerState = {
    ...createDefaultState(),
    expandedPaths: ['file:///workspace/outer', 'file:///workspace/outer/inner'],
    root: 'file:///workspace',
  }
  const { expandedPaths } = state

  const result = await loadContent(state, undefined)

  expect(result.items).toStrictEqual([
    expect.objectContaining({ type: DirectoryExpanded, uri: 'file:///workspace/outer' }),
    expect.objectContaining({ type: DirectoryExpanded, uri: 'file:///workspace/outer/inner' }),
    expect.objectContaining({ type: File, uri: 'file:///workspace/outer/inner/file.txt' }),
  ])
  expect(result.expandedPaths).toStrictEqual(expandedPaths)
  expect(mockRpc.invocations).toContainEqual(['FileSystem.readDirWithFileTypes', 'file:///workspace/outer/inner'])
})
