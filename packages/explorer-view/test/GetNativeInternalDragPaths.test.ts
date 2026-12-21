import { expect, test } from '@jest/globals'
import { getNativeInternalDragPaths } from '../src/parts/GetNativeInternalDragPaths/GetNativeInternalDragPaths.ts'

test('recognizes the files of the explorer native drag', () => {
  expect(getNativeInternalDragPaths(['/workspace/a.txt', '/workspace/b.txt'], ['/workspace/b.txt', '/workspace/a.txt'])).toStrictEqual([
    '/workspace/a.txt',
    '/workspace/b.txt',
  ])
})

test('matches file uris of the explorer against dropped file system paths', () => {
  expect(getNativeInternalDragPaths(['file:///workspace/my%20file.txt'], ['/workspace/my file.txt'])).toStrictEqual([
    'file:///workspace/my%20file.txt',
  ])
})

test('matches windows paths regardless of the path separator', () => {
  expect(getNativeInternalDragPaths(['file:///C:/workspace/a.txt'], ['C:\\workspace\\a.txt'])).toStrictEqual(['file:///C:/workspace/a.txt'])
})

test.each([
  { dropped: ['/workspace/a.txt'], native: [] },
  { dropped: [], native: ['/workspace/a.txt'] },
  { dropped: ['/home/user/a.txt'], native: ['/workspace/a.txt'] },
  { dropped: ['/workspace/a.txt'], native: ['/workspace/a.txt', '/workspace/b.txt'] },
  { dropped: ['/workspace/a.txt', '/workspace/c.txt'], native: ['/workspace/a.txt', '/workspace/b.txt'] },
])('treats other dropped files as external: %j', ({ dropped, native }) => {
  expect(getNativeInternalDragPaths(native, dropped)).toStrictEqual([])
})
