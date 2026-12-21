import { expect, test } from '@jest/globals'
import * as GetExcluded from '../src/parts/GetExcluded/GetExcluded.ts'

test('getExcluded - returns empty array for undefined', () => {
  expect(GetExcluded.getExcluded(undefined)).toStrictEqual([])
})

test('getExcluded - returns enabled patterns', () => {
  expect(GetExcluded.getExcluded({ '**/.git': true, '**/.svn': false, '**/*.tmp': true })).toStrictEqual(['**/.git', '**/*.tmp'])
})

test('getExcluded - ignores non-boolean truthy values', () => {
  expect(GetExcluded.getExcluded({ '**/*.js': { when: '$(basename).ts' }, '**/*.map': 1 })).toStrictEqual([])
})

test('getExcluded - returns empty array for invalid values', () => {
  expect(GetExcluded.getExcluded(null)).toStrictEqual([])
  expect(GetExcluded.getExcluded([])).toStrictEqual([])
  expect(GetExcluded.getExcluded('**/.git')).toStrictEqual([])
})
