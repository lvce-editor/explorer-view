import { expect, test } from '@jest/globals'
import { RendererWorker } from '@lvce-editor/rpc-registry'
import type { ExplorerItem } from '../src/parts/ExplorerItem/ExplorerItem.ts'
import type { ExplorerState } from '../src/parts/ExplorerState/ExplorerState.ts'
import { createDefaultState } from '../src/parts/CreateDefaultState/CreateDefaultState.ts'
import * as DirentType from '../src/parts/DirentType/DirentType.ts'
import * as ExplorerEditingType from '../src/parts/ExplorerEditingType/ExplorerEditingType.ts'
import { rebaseState } from '../src/parts/RebaseState/RebaseState.ts'

const createItem = (path: string, type: number): ExplorerItem => {
  const parts = path.split('/')
  return { depth: parts.length - 1, name: parts.at(-1) || '', posInSet: 1, selected: false, setSize: 1, type, uri: `/test${path}` }
}

const a = createItem('/a', DirentType.Directory)
const b = createItem('/b', DirentType.Directory)
const c = createItem('/c.txt', DirentType.File)
const aExpanded = createItem('/a', DirentType.DirectoryExpanded)
const bExpanded = createItem('/b', DirentType.DirectoryExpanded)
const a1 = createItem('/a/a1.txt', DirentType.File)
const b1 = createItem('/b/b1.txt', DirentType.File)

const startState: ExplorerState = {
  ...createDefaultState(),
  focusedIndex: 0,
  items: [a, b, c],
  root: '/test',
}

const getUris = (state: ExplorerState): readonly string[] => {
  const { items } = state
  return items.map((item) => item.uri)
}

test('returns the result when nothing else has changed', async () => {
  const commandState = { ...startState, focusedIndex: 1 }
  await expect(rebaseState(startState, commandState, startState)).resolves.toBe(commandState)
})

test('returns the current state when the command has not changed anything', async () => {
  const currentState = { ...startState, focusedIndex: 1 }
  await expect(rebaseState(startState, startState, currentState)).resolves.toBe(currentState)
})

test('ignores a result for the previous workspace folder', async () => {
  const currentState = { ...startState, items: [], root: '/other' }
  const commandState = { ...startState, items: [aExpanded, a1, b, c] }
  await expect(rebaseState(startState, commandState, currentState)).resolves.toBe(currentState)
})

test('keeps the item that was focused in the meantime', async () => {
  const commandState = { ...startState, focusedIndex: 0, items: [aExpanded, a1, b, c] }
  const currentState = { ...startState, focusedIndex: 2 }
  const result = await rebaseState(startState, commandState, currentState)
  expect(getUris(result)).toStrictEqual(['/test/a', '/test/a/a1.txt', '/test/b', '/test/c.txt'])
  expect(result.focusedIndex).toBe(3)
})

test('keeps the list unfocused when the focus was removed in the meantime', async () => {
  const commandState = { ...startState, items: [aExpanded, a1, b, c] }
  const currentState = { ...startState, focusedIndex: -1 }
  await expect(rebaseState(startState, commandState, currentState)).resolves.toMatchObject({ focusedIndex: -1 })
})

test('combines folders that were expanded by both commands', async () => {
  using _mockRpc = RendererWorker.registerMockRpc({
    'FileSystem.readDirWithFileTypes'(path: string) {
      switch (path) {
        case '/test':
          return [a, b, c].map(({ name, type }) => ({ name, type }))
        case '/test/a':
          return [{ name: 'a1.txt', type: DirentType.File }]
        case '/test/b':
          return [{ name: 'b1.txt', type: DirentType.File }]
        default:
          throw new Error(`unexpected path ${path}`)
      }
    },
  })
  const commandState = { ...startState, expandedPaths: ['/test/a'], items: [aExpanded, a1, b, c] }
  const currentState = { ...startState, expandedPaths: ['/test/b'], focusedIndex: 1, items: [a, bExpanded, b1, c] }
  const result = await rebaseState(startState, commandState, currentState)
  expect(getUris(result)).toStrictEqual(['/test/a', '/test/a/a1.txt', '/test/b', '/test/b/b1.txt', '/test/c.txt'])
  expect(result.focusedIndex).toBe(2)
})

test('does not open an input late', async () => {
  const commandState = { ...startState, editingIndex: 1, editingType: ExplorerEditingType.CreateFile, items: [a, b, c, c] }
  const currentState = { ...startState, focusedIndex: 1 }
  await expect(rebaseState(startState, commandState, currentState)).resolves.toBe(currentState)
})

test('does not disturb an input that was opened in the meantime', async () => {
  const commandState = { ...startState, focusedIndex: 0, items: [aExpanded, a1, b, c] }
  const editingItems = [a, b, createItem('/c.txt', DirentType.EditingFile)]
  const currentState = { ...startState, editingIndex: 2, editingSessionId: 1, editingValue: 'd', focusedIndex: 2, items: editingItems }
  const result = await rebaseState(startState, commandState, currentState)
  expect(result).toMatchObject({ editingIndex: 2, editingValue: 'd', focusedIndex: 2 })
  expect(result.items).toBe(editingItems)
})

test('does not show the error of an edit that was cancelled', async () => {
  const editingState = { ...startState, editingIndex: 2, editingSessionId: 1 }
  const commandState = { ...editingState, editingErrorMessage: 'oops' }
  const currentState = { ...editingState, editingIndex: -1, items: [a, b, c] }
  await expect(rebaseState(editingState, commandState, currentState)).resolves.toMatchObject({ editingErrorMessage: '', editingIndex: -1 })
})

test('removes an error that was shown while the edit was accepted', async () => {
  const editingState = { ...startState, editingIndex: 2, editingSessionId: 1, editingValue: 'd' }
  const commandState = { ...editingState, editingIndex: -1, items: [a, b, c] }
  const currentState = { ...editingState, editingErrorMessage: 'already exists' }
  await expect(rebaseState(editingState, commandState, currentState)).resolves.toMatchObject({ editingErrorMessage: '', editingIndex: -1 })
})

test('resets the files that the command was moving', async () => {
  const commandState = { ...startState, movingUris: [] }
  const currentState = { ...startState, movingUris: ['/test/c.txt'] }
  await expect(rebaseState(startState, commandState, currentState)).resolves.toMatchObject({ movingUris: [] })
})
