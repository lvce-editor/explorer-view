import { expect, test } from '@jest/globals'
import * as DirentType from '../src/parts/DirentType/DirentType.ts'
import { sanitizeDirents } from '../src/parts/SanitizeDirents/SanitizeDirents.ts'

test('keeps a valid listing', () => {
  const dirents = [{ name: 'a.txt', type: DirentType.File }]
  expect(sanitizeDirents(dirents)).toBe(dirents)
})

test('leaves out entries without a name', () => {
  const valid = { name: 'a.txt', type: DirentType.File }
  expect(sanitizeDirents([null, 'x', {}, { name: '' }, { name: 1 }, valid])).toStrictEqual([valid])
})

test.each([null, undefined, 'x', {}])('rejects a listing that is not an array: %p', (dirents) => {
  expect(() => sanitizeDirents(dirents)).toThrow('The file system provider returned an invalid folder listing')
})
