import { expect, test } from '@jest/globals'
import { getFileSystemPath, normalizeFileSystemPath } from '../src/parts/GetFileSystemPath/GetFileSystemPath.ts'

test.each([
  ['/workspace/a.txt', '/workspace/a.txt'],
  ['C:\\workspace\\a.txt', 'C:\\workspace\\a.txt'],
  ['file:///workspace/a.txt', '/workspace/a.txt'],
  ['file:///workspace/my%20file.txt', '/workspace/my file.txt'],
  ['file:///C:/workspace/a.txt', 'C:\\workspace\\a.txt'],
  ['file://server/share/a.txt', ''],
  ['memfs:///workspace/a.txt', ''],
  ['remote-ssh://host/workspace/a.txt', ''],
  ['', ''],
])('getFileSystemPath(%j)', (uri, expected) => {
  expect(getFileSystemPath(uri)).toBe(expected)
})

test.each([
  ['C:\\workspace\\a', 'C:/workspace/a'],
  ['/workspace/a/', '/workspace/a'],
  ['/', '/'],
])('normalizeFileSystemPath(%j)', (path, expected) => {
  expect(normalizeFileSystemPath(path)).toBe(expected)
})
