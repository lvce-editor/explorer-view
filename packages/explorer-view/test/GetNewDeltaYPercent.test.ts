import { expect, test } from '@jest/globals'
import { getNewDeltaYPercent } from '../src/parts/GetNewDeltaYPercent/GetNewDeltaYPercent.ts'

test('getNewDeltaYPercent - top', () => {
  expect(getNewDeltaYPercent(100, 20, 5)).toStrictEqual({
    handleOffset: 5,
    percent: 0,
  })
})

test('getNewDeltaYPercent - middle', () => {
  expect(getNewDeltaYPercent(100, 20, 50)).toStrictEqual({
    handleOffset: 10,
    percent: 0.5,
  })
})

test('getNewDeltaYPercent - bottom', () => {
  expect(getNewDeltaYPercent(100, 20, 95)).toStrictEqual({
    handleOffset: 15,
    percent: 1,
  })
})
