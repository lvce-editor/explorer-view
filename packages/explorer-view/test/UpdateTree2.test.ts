import { test, expect } from '@jest/globals'
import type { ExplorerItem } from '../src/parts/ExplorerItem/ExplorerItem.ts'
import * as DirentType from '../src/parts/DirentType/DirentType.ts'
import { updateTree2 } from '../src/parts/UpdateTree2/UpdateTree2.ts'

test('updateTree2 - merges updates into existing tree', () => {
  const rootItems: readonly ExplorerItem[] = [
    { depth: 1, name: 'src', posInSet: 1, selected: false, setSize: 1, type: DirentType.Directory, uri: '/workspace/src' },
  ]
  const childItems: readonly ExplorerItem[] = [
    { depth: 2, name: 'index.ts', posInSet: 1, selected: false, setSize: 1, type: DirentType.File, uri: '/workspace/src/index.ts' },
  ]
  expect(updateTree2({ '': rootItems }, { '/src': childItems })).toStrictEqual({
    '': rootItems,
    '/src': childItems,
  })
})

test('updateTree2 - update overrides existing path', () => {
  const oldItems: readonly ExplorerItem[] = [
    { depth: 1, name: 'old.txt', posInSet: 1, selected: false, setSize: 1, type: DirentType.File, uri: '/workspace/old.txt' },
  ]
  const newItems: readonly ExplorerItem[] = [
    { depth: 1, name: 'new.txt', posInSet: 1, selected: false, setSize: 1, type: DirentType.File, uri: '/workspace/new.txt' },
  ]
  expect(updateTree2({ '': oldItems }, { '': newItems })).toStrictEqual({
    '': newItems,
  })
})
