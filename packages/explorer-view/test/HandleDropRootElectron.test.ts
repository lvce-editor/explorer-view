import { expect, test } from '@jest/globals'
import { RendererWorker, SourceControlWorker } from '@lvce-editor/rpc-registry'
import type { ExplorerState } from '../src/parts/ExplorerState/ExplorerState.ts'
import { createDefaultState } from '../src/parts/CreateDefaultState/CreateDefaultState.ts'
import { handleDrop } from '../src/parts/HandleDropRootElectron/HandleDropRootElectron.ts'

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

test('handleDropRootElectron opens dropped folder as workspace when workspace is empty', async () => {
  using mockRpc = RendererWorker.registerMockRpc(
    withPreferencesGetMany({
      'FileSystem.isReadonly'() {
        return false
      },
      'FileSystem.readDirWithFileTypes'() {
        return [{ isDirectory: false, isFile: true, name: 'inside.txt' }]
      },
      'Preferences.get'() {
        return false
      },
      'Workspace.getUri'() {
        return 'file:///home/simon/dotfiles'
      },
      'Workspace.setPath'() {
        return undefined
      },
    }),
  )
  const mockSourceControlRpc = SourceControlWorker.registerMockRpc({
    'SourceControl.getEnabledProviderIds'() {
      return []
    },
  })
  const state: ExplorerState = {
    ...createDefaultState(),
    root: '',
  }
  const fileHandle = {
    kind: 'directory',
    name: 'dotfiles',
  } as FileSystemDirectoryHandle
  const fileHandles: readonly FileSystemHandle[] = [fileHandle]

  const result = await handleDrop(state, fileHandles, ['/home/simon/dotfiles'])

  expect(result.root).toBe('file:///home/simon/dotfiles')
  expect(result.dropTargets).toStrictEqual([])
  expect(result.items).toHaveLength(1)
  expect(mockRpc.invocations.filter(([method]) => method !== 'FileSystem.getDirectoryVersion')).toStrictEqual([
    ['Workspace.setPath', '/home/simon/dotfiles'],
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
    ['FileSystem.isReadonly', 'file:///home/simon/dotfiles'],
    ['FileSystem.readDirWithFileTypes', 'file:///home/simon/dotfiles'],
  ])
  expect(mockSourceControlRpc.invocations.filter(([method]) => method !== 'FileSystem.getDirectoryVersion')).toStrictEqual([])
})

test('handleDropRootElectron ignores dropped file when workspace is empty', async () => {
  using mockRpc = RendererWorker.registerMockRpc({})
  const state: ExplorerState = {
    ...createDefaultState(),
    dropTargets: [0],
    root: '',
  }
  const fileHandles: readonly FileSystemHandle[] = [{ kind: 'file', name: 'dropped-file.txt' } as FileSystemFileHandle]

  const result = await handleDrop(state, fileHandles, ['/home/simon/dropped-file.txt'])

  expect(result.root).toBe('')
  expect(result.dropTargets).toStrictEqual([])
  expect(result.items).toStrictEqual([])
  expect(mockRpc.invocations.filter(([method]) => method !== 'FileSystem.getDirectoryVersion')).toStrictEqual([])
})
