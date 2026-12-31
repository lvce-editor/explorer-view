import { expect, test } from '@jest/globals'
import * as DirentType from '../src/parts/DirentType/DirentType.ts'
import { getKnownDirents } from '../src/parts/GetKnownDirents/GetKnownDirents.ts'

const items = [
  { depth: 1, name: 'a', selected: false, type: DirentType.DirectoryExpanded, uri: '/test/a' },
  { depth: 2, name: 'nested', selected: false, type: DirentType.DirectoryExpanded, uri: '/test/a/nested' },
  { depth: 3, name: 'deep.txt', selected: false, type: DirentType.File, uri: '/test/a/nested/deep.txt' },
  { depth: 2, name: '', selected: false, type: DirentType.EditingFile, uri: '/test/a' },
  { depth: 1, name: 'b.txt', selected: false, type: DirentType.EditingFile, uri: '/test/b.txt' },
]

test('returns the displayed entries of the root', () => {
  expect(getKnownDirents(items, '/test', '/test')).toStrictEqual([
    { name: 'a', type: DirentType.Directory },
    { name: 'b.txt', type: DirentType.File },
  ])
})

test('returns the displayed entries of a folder without the input for a new file', () => {
  expect(getKnownDirents(items, '/test', '/test/a')).toStrictEqual([{ name: 'nested', type: DirentType.Directory }])
})

test('returns nothing for a folder that is not displayed', () => {
  expect(getKnownDirents(items, '/test', '/test/other')).toStrictEqual([])
})
