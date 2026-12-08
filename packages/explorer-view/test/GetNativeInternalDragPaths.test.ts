import { expect, test } from '@jest/globals'
import { getNativeInternalDragPaths } from '../src/parts/GetNativeInternalDragPaths/GetNativeInternalDragPaths.ts'

test('recognizes the files of the explorer native drag', () => {
  expect(getNativeInternalDragPaths(['/workspace/a.txt', '/workspace/b.txt'], ['/workspace/b.txt', '/workspace/a.txt'])).toEqual([
    '/workspace/a.txt',
    '/workspace/b.txt',
  ])
})

test.each([
  { dropped: ['/workspace/a.txt'], native: [] },
  { dropped: [], native: ['/workspace/a.txt'] },
  { dropped: ['/home/user/a.txt'], native: ['/workspace/a.txt'] },
  { dropped: ['/workspace/a.txt'], native: ['/workspace/a.txt', '/workspace/b.txt'] },
  { dropped: ['/workspace/a.txt', '/workspace/c.txt'], native: ['/workspace/a.txt', '/workspace/b.txt'] },
])('treats other dropped files as external: %j', ({ dropped, native }) => {
  expect(getNativeInternalDragPaths(native, dropped)).toEqual([])
})
