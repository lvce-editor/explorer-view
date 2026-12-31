import { expect, test } from '@jest/globals'
import { isMissingError } from '../src/parts/IsMissingError/IsMissingError.ts'

test('detects a missing folder by code', () => {
  const error = Object.assign(new Error('not found'), { code: 'ENOENT' })
  expect(isMissingError(error)).toBe(true)
})

test('detects a missing folder by message', () => {
  expect(isMissingError(new Error('ENOTDIR: not a directory'))).toBe(true)
})

test('does not treat other errors as a missing folder', () => {
  expect(isMissingError(new Error('connection lost'))).toBe(false)
})
