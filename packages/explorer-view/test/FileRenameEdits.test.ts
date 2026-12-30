import { afterEach, beforeEach, expect, jest, test } from '@jest/globals'
import { ExtensionManagementWorker, RendererWorker } from '@lvce-editor/rpc-registry'
import type { ExplorerState } from '../src/parts/ExplorerState/ExplorerState.ts'
import { createDefaultState } from '../src/parts/CreateDefaultState/CreateDefaultState.ts'
import * as DirentType from '../src/parts/DirentType/DirentType.ts'
import { renameWithEdits } from '../src/parts/FileRenameEdits/FileRenameEdits.ts'
import { handleInternalDrop } from '../src/parts/HandleInternalDrop/HandleInternalDrop.ts'
import { handlePasteCut } from '../src/parts/HandlePasteCut/HandlePasteCut.ts'

interface MockDocument {
  readonly modified: boolean
  readonly text: string
}

const importText = "import './a.ts'\n"
const importEdits = [{ deleted: 6, inserted: './b.ts', offset: 8 }]
const updatedText = "import './b.ts'\n"
const file = { isFolder: false, newUri: '/test/b.ts', oldUri: '/test/a.ts' }

const createWorkspace = (
  files: Record<string, string>,
  editors: Record<string, MockDocument> = {},
): {
  readonly commands: Record<string, (...args: any[]) => any>
  readonly editors: Map<string, MockDocument>
  readonly files: Map<string, string>
} => {
  const disk = new Map(Object.entries(files))
  const open = new Map(Object.entries(editors))
  const move = <T>(map: Map<string, T>, oldUri: string, newUri: string): void => {
    const entries = map.entries().toArray()
    for (const [uri, value] of entries) {
      if (!(uri === oldUri || uri.startsWith(`${oldUri}/`))) {
        continue
      }

      map.delete(uri)
      map.set(newUri + uri.slice(oldUri.length), value)
    }
  }
  return {
    commands: {
      'FileSystem.readDirWithFileTypes': () => [],
      'FileSystem.readFile': (uri: string) => disk.get(uri),
      'FileSystem.rename'(oldUri: string, newUri: string): void {
        move(disk, oldUri, newUri)
        move(open, oldUri, newUri)
      },
      'FileSystem.writeFile'(uri: string, content: string): void {
        disk.set(uri, content)
      },
      'GetActiveEditor.getOpenEditorUris': () => open.keys().toArray(),
      'GetActiveEditor.getOpenTextDocument'(uri: string): unknown {
        const document = open.get(uri)
        return document && { ...document, id: 1, uri }
      },
      'GetActiveEditor.updateOpenTextDocument'(uri: string, expectedText: string, text: string): void {
        const document = open.get(uri)
        expect(document?.text).toBe(expectedText)
        open.set(uri, { modified: document?.modified === true, text })
        if (!document?.modified) {
          disk.set(uri, text)
        }
      },
    },
    editors: open,
    files: disk,
  }
}

const consoleError = jest.spyOn(console, 'error')
const consoleWarn = jest.spyOn(console, 'warn')

beforeEach(() => {
  consoleError.mockReset().mockImplementation(() => {})
  consoleWarn.mockReset().mockImplementation(() => {})
})

afterEach(() => {
  jest.useRealTimers()
})

test('requests edits before the rename and applies them to closed files afterwards', async () => {
  const workspace = createWorkspace({ '/test/a.ts': '', '/test/c.ts': importText, '/test/d.ts': importText })
  using rendererRpc = RendererWorker.registerMockRpc(workspace.commands)
  using extensionRpc = ExtensionManagementWorker.registerMockRpc({
    'Extensions.executeFileRenameProviders'() {
      expect(workspace.files.has('/test/a.ts')).toBe(true)
      return [
        { edits: importEdits, uri: '/test/c.ts' },
        { edits: importEdits, uri: '/test/d.ts' },
      ]
    },
  })

  await renameWithEdits([file], () => RendererWorker.invoke('FileSystem.rename', file.oldUri, file.newUri))

  expect(extensionRpc.invocations).toStrictEqual([['Extensions.executeFileRenameProviders', [file], []]])
  expect(Object.fromEntries(workspace.files)).toStrictEqual({ '/test/b.ts': '', '/test/c.ts': updatedText, '/test/d.ts': updatedText })
  // Only the last write refreshes the workspace views.
  expect(rendererRpc.invocations.filter(([method]) => method === 'FileSystem.writeFile')).toStrictEqual([
    ['FileSystem.writeFile', '/test/c.ts', updatedText, 'utf8', false],
    ['FileSystem.writeFile', '/test/d.ts', updatedText, 'utf8', true],
  ])
  expect(consoleError).not.toHaveBeenCalled()
})

test('updates open editors and keeps unsaved changes unsaved', async () => {
  const workspace = createWorkspace(
    { '/test/a.ts': '', '/test/clean.ts': importText, '/test/dirty.ts': '' },
    { '/test/clean.ts': { modified: false, text: importText }, '/test/dirty.ts': { modified: true, text: importText } },
  )
  using _rendererRpc = RendererWorker.registerMockRpc(workspace.commands)
  using extensionRpc = ExtensionManagementWorker.registerMockRpc({
    'Extensions.executeFileRenameProviders': () => [
      { edits: importEdits, uri: '/test/clean.ts' },
      { edits: importEdits, uri: '/test/dirty.ts' },
    ],
  })

  await renameWithEdits([file], async () => {})

  expect(extensionRpc.invocations).toStrictEqual([
    [
      'Extensions.executeFileRenameProviders',
      [file],
      [
        { text: importText, uri: '/test/clean.ts' },
        { text: importText, uri: '/test/dirty.ts' },
      ],
    ],
  ])
  expect(workspace.editors.get('/test/clean.ts')).toStrictEqual({ modified: false, text: updatedText })
  expect(workspace.files.get('/test/clean.ts')).toBe(updatedText)
  expect(workspace.editors.get('/test/dirty.ts')).toStrictEqual({ modified: true, text: updatedText })
  expect(workspace.files.get('/test/dirty.ts')).toBe('')
})

test('updates unsaved editors inside of a renamed folder', async () => {
  const workspace = createWorkspace({ '/test/lib/c.ts': '' }, { '/test/lib/c.ts': { modified: true, text: importText } })
  using _rendererRpc = RendererWorker.registerMockRpc(workspace.commands)
  using _extensionRpc = ExtensionManagementWorker.registerMockRpc({
    'Extensions.executeFileRenameProviders': () => [{ edits: importEdits, uri: '/test/core/c.ts' }],
  })

  const folder = { isFolder: true, newUri: '/test/core', oldUri: '/test/lib' }
  await renameWithEdits([folder], () => RendererWorker.invoke('FileSystem.rename', folder.oldUri, folder.newUri))

  expect(workspace.editors.get('/test/core/c.ts')).toStrictEqual({ modified: true, text: updatedText })
  expect(workspace.files.get('/test/core/c.ts')).toBe('')
})

test('does not overwrite text that changed during the rename and still updates other files', async () => {
  const workspace = createWorkspace(
    { '/test/c.ts': importText, '/test/closed.ts': importText },
    { '/test/c.ts': { modified: false, text: importText }, '/test/closed.ts': { modified: true, text: `// unsaved\n${importText}` } },
  )
  using _rendererRpc = RendererWorker.registerMockRpc(workspace.commands)
  using _extensionRpc = ExtensionManagementWorker.registerMockRpc({
    'Extensions.executeFileRenameProviders': () => [
      { edits: importEdits, uri: '/test/c.ts' },
      { edits: importEdits, uri: '/test/closed.ts' },
      { edits: importEdits, uri: '/test/opened.ts' },
      { edits: importEdits, uri: '/test/other.ts' },
    ],
  })
  const typed = { modified: true, text: `typed ${importText}` }

  await renameWithEdits([file], () => {
    workspace.editors.set('/test/c.ts', typed)
    workspace.editors.delete('/test/closed.ts')
    workspace.editors.set('/test/opened.ts', typed)
    workspace.files.set('/test/other.ts', importText)
    return Promise.resolve()
  })

  expect(workspace.editors.get('/test/c.ts')).toStrictEqual(typed)
  expect(workspace.files.get('/test/closed.ts')).toBe(importText)
  expect(workspace.editors.get('/test/opened.ts')).toStrictEqual(typed)
  expect(workspace.files.get('/test/other.ts')).toBe(updatedText)
  expect(consoleError).toHaveBeenCalledTimes(3)
})

test('renames files when the provider request fails', async () => {
  using _rendererRpc = RendererWorker.registerMockRpc(createWorkspace({}).commands)
  using _extensionRpc = ExtensionManagementWorker.registerMockRpc({
    'Extensions.executeFileRenameProviders'() {
      throw new Error('command not found')
    },
  })
  const rename = jest.fn(async () => {})
  await renameWithEdits([file], rename)
  expect(rename).toHaveBeenCalledTimes(1)
  expect(consoleWarn).toHaveBeenCalledTimes(1)
})

test('renames files when a provider does not respond', async () => {
  jest.useFakeTimers()
  using _rendererRpc = RendererWorker.registerMockRpc(createWorkspace({}).commands)
  using _extensionRpc = ExtensionManagementWorker.registerMockRpc({
    'Extensions.executeFileRenameProviders': () => Promise.withResolvers<never>().promise,
  })
  const rename = jest.fn(async () => {})
  const renaming = renameWithEdits([file], rename)
  await jest.advanceTimersByTimeAsync(9000)
  expect(rename).not.toHaveBeenCalled()
  await jest.advanceTimersByTimeAsync(1000)
  await renaming
  expect(rename).toHaveBeenCalledTimes(1)
})

test('renames files when an open editor does not respond', async () => {
  jest.useFakeTimers()
  using _rendererRpc = RendererWorker.registerMockRpc({
    'GetActiveEditor.getOpenEditorUris': () => Promise.withResolvers<never>().promise,
  })
  const rename = jest.fn(async () => {})
  const renaming = renameWithEdits([file], rename)
  await jest.advanceTimersByTimeAsync(10_000)
  await renaming
  expect(rename).toHaveBeenCalledTimes(1)
})

test('applies no edits when the rename fails', async () => {
  using rendererRpc = RendererWorker.registerMockRpc(createWorkspace({ '/test/c.ts': importText }).commands)
  using _extensionRpc = ExtensionManagementWorker.registerMockRpc({
    'Extensions.executeFileRenameProviders': () => [{ edits: importEdits, uri: '/test/c.ts' }],
  })
  await expect(renameWithEdits([file], () => Promise.reject(new Error('EACCES')))).rejects.toThrow('EACCES')
  expect(rendererRpc.invocations.some(([method]) => method === 'FileSystem.writeFile')).toBe(false)
})

test('routes requests through the owning application', async () => {
  using rendererRpc = RendererWorker.registerMockRpc({
    'Application.execute': (_id: string, method: string) => (method.endsWith('Uris') ? [] : undefined),
  })
  using extensionRpc = ExtensionManagementWorker.registerMockRpc({ 'Extensions.invokeForApplication': () => [] })
  await renameWithEdits([file], async () => {}, 'preview')
  expect(rendererRpc.invocations).toStrictEqual([['Application.execute', 'preview', 'GetActiveEditor.getOpenEditorUris']])
  expect(extensionRpc.invocations).toStrictEqual([
    ['Extensions.invokeForApplication', 'preview', 'Extensions.executeFileRenameProviders', [file], []],
  ])
})

const items = [
  { depth: 1, name: 'lib', selected: false, type: DirentType.DirectoryExpanded, uri: '/test/lib' },
  { depth: 1, name: 'src', selected: false, type: DirentType.Directory, uri: '/test/src' },
  { depth: 1, name: 'a.ts', selected: false, type: DirentType.File, uri: '/test/a.ts' },
]

test('dragged files and folders are renamed as one batch', async () => {
  const workspace = createWorkspace({ '/test/a.ts': '', '/test/lib/c.ts': '' })
  using _rendererRpc = RendererWorker.registerMockRpc(workspace.commands)
  using extensionRpc = ExtensionManagementWorker.registerMockRpc({ 'Extensions.executeFileRenameProviders': () => [] })
  await handleInternalDrop({ ...createDefaultState(), items, root: '/test' }, ['/test/lib', '/test/a.ts'], 1)
  expect(extensionRpc.invocations).toStrictEqual([
    [
      'Extensions.executeFileRenameProviders',
      [
        { isFolder: true, newUri: '/test/src/lib', oldUri: '/test/lib' },
        { isFolder: false, newUri: '/test/src/a.ts', oldUri: '/test/a.ts' },
      ],
      [],
    ],
  ])
  expect(Object.fromEntries(workspace.files)).toStrictEqual({ '/test/src/a.ts': '', '/test/src/lib/c.ts': '' })
})

test('cut and pasted folders are recognized even when they are no longer visible', async () => {
  const workspace = createWorkspace({ '/test/a.ts': '', '/test/hidden/lib/c.ts': '' })
  using _rendererRpc = RendererWorker.registerMockRpc({ ...workspace.commands, 'FileSystem.stat': () => DirentType.Directory })
  using extensionRpc = ExtensionManagementWorker.registerMockRpc({ 'Extensions.executeFileRenameProviders': () => [] })
  const state: ExplorerState = { ...createDefaultState(), focusedIndex: 1, items, root: '/test' }
  await handlePasteCut(state, { files: ['/test/a.ts', '/test/hidden/lib'], source: 'gnomeCopiedFiles', type: 'cut' })
  expect(extensionRpc.invocations[0].slice(1)).toStrictEqual([
    [
      { isFolder: false, newUri: '/test/src/a.ts', oldUri: '/test/a.ts' },
      { isFolder: true, newUri: '/test/src/lib', oldUri: '/test/hidden/lib' },
    ],
    [],
  ])
})
