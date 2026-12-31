import { expect, test } from '@jest/globals'
import * as DirentType from '../src/parts/DirentType/DirentType.ts'
import { mergeTrees } from '../src/parts/MergeTrees/MergeTrees.ts'

test('keeps folders expanded when their parent is read again', () => {
  const a = {
    '': [
      { name: 'a', type: DirentType.DirectoryExpanded },
      { name: 'b', type: DirentType.Directory },
    ],
    '/a': [{ name: 'a1.txt', type: DirentType.File }],
  }
  const b = {
    '': [
      { name: 'a', type: DirentType.Directory },
      { name: 'b', type: DirentType.Directory },
      { name: 'new.txt', type: DirentType.File },
    ],
  }
  expect(mergeTrees(a, b)).toStrictEqual({
    '': [
      { name: 'a', type: DirentType.DirectoryExpanded },
      { name: 'b', type: DirentType.Directory },
      { name: 'new.txt', type: DirentType.File },
    ],
    '/a': [{ name: 'a1.txt', type: DirentType.File }],
  })
})
