import { expect, test } from '@jest/globals'
import * as DirentType from '../src/parts/DirentType/DirentType.ts'
import { getPasteCopyTargetUri } from '../src/parts/GetPasteCopyTargetUri/GetPasteCopyTargetUri.ts'

test('getPasteCopyTargetUri - pastes into focused folder', () => {
  const items = [{ depth: 0, name: 'b', selected: false, type: DirentType.Directory, uri: '/test/b' }]
  expect(getPasteCopyTargetUri(items, 0, '/test', '/', ['/test/a'])).toBe('/test/b')
})

test('getPasteCopyTargetUri - pastes into parent of focused file', () => {
  const items = [{ depth: 1, name: 'file.txt', selected: false, type: DirentType.File, uri: '/test/a/file.txt' }]
  expect(getPasteCopyTargetUri(items, 0, '/test', '/', ['/test/a/file.txt'])).toBe('/test/a')
})

test('getPasteCopyTargetUri - pastes copied folder next to itself', () => {
  const items = [{ depth: 0, name: 'a', selected: true, type: DirentType.Directory, uri: '/test/a' }]
  expect(getPasteCopyTargetUri(items, 0, '/test', '/', ['/test/a'])).toBe('/test')
})

test('getPasteCopyTargetUri - pastes copied nested folder next to itself', () => {
  const items = [
    { depth: 0, name: 'a', selected: false, type: DirentType.DirectoryExpanded, uri: '/test/a' },
    { depth: 1, name: 'b', selected: true, type: DirentType.Directory, uri: '/test/a/b' },
  ]
  expect(getPasteCopyTargetUri(items, 1, '/test', '/', ['/test/a/b'])).toBe('/test/a')
})

test('getPasteCopyTargetUri - no focused item pastes into root', () => {
  expect(getPasteCopyTargetUri([], -1, '/test', '/', ['/test'])).toBe('/test')
})
