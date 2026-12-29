import { expect, test } from '@jest/globals'
import * as DirentType from '../src/parts/DirentType/DirentType.ts'
import { isFolder } from '../src/parts/IsFolder/IsFolder.ts'

test('detects folders in every expansion state', () => {
  expect(isFolder(DirentType.Directory)).toBe(true)
  expect(isFolder(DirentType.DirectoryExpanded)).toBe(true)
  expect(isFolder(DirentType.DirectoryExpanding)).toBe(true)
  expect(isFolder(DirentType.File)).toBe(false)
  expect(isFolder(DirentType.SymLinkFolder)).toBe(false)
})
