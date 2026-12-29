import { expect, test } from '@jest/globals'
import { applyTextEdits } from '../src/parts/ApplyTextEdits/ApplyTextEdits.ts'

test('applies edits by their offset in the original text', () => {
  const edits = [
    { deleted: 1, inserted: 'three', offset: 4 },
    { deleted: 1, inserted: 'one', offset: 0 },
  ]
  expect(applyTextEdits('1 2 3', edits)).toBe('one 2 three')
})

test('inserts and removes text', () => {
  expect(applyTextEdits('ac', [{ deleted: 0, inserted: 'b', offset: 1 }])).toBe('abc')
  expect(applyTextEdits('abc', [{ deleted: 1, inserted: '', offset: 1 }])).toBe('ac')
  expect(applyTextEdits('abc', [])).toBe('abc')
})

test('rejects edits that overlap or do not fit the text', () => {
  const overlapping = [
    { deleted: 2, inserted: '', offset: 0 },
    { deleted: 1, inserted: '', offset: 1 },
  ]
  expect(() => applyTextEdits('abc', overlapping)).toThrow(RangeError)
  expect(() => applyTextEdits('abc', [{ deleted: 2, inserted: '', offset: 2 }])).toThrow(RangeError)
})
