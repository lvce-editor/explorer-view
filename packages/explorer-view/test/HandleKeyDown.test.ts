import { afterEach, expect, jest, test } from '@jest/globals'
import type { ExplorerState } from '../src/parts/ExplorerState/ExplorerState.ts'
import { createDefaultState } from '../src/parts/CreateDefaultState/CreateDefaultState.ts'
import { handleKeyDown } from '../src/parts/HandleKeyDown/HandleKeyDown.ts'

jest.useFakeTimers()

afterEach(() => {
  jest.clearAllTimers()
})

test('handleKeyDown - empty state', () => {
  const state = createDefaultState()
  const newState = handleKeyDown(state, false, 'a')
  expect(newState.focusWord).toBe('a')
  expect(newState.focusedIndex).toBe(0)
})

test.each([
  { expectedIndex: 1, expectedWord: 'b', keys: ['b'], name: 'with items' },
  { expectedIndex: 0, expectedWord: 'x', keys: ['x'], name: 'no match' },
  { expectedIndex: 1, expectedWord: 'ba', keys: ['b', 'a'], name: 'multiple characters' },
  { expectedIndex: 1, expectedWord: 'b', keys: ['B'], name: 'supports uppercase keys' },
] as const)('handleKeyDown - $name', ({ expectedIndex, expectedWord, keys }) => {
  const state: ExplorerState = {
    ...createDefaultState(),
    items: [
      { depth: 0, name: 'apple', selected: false, type: 0, uri: '/apple' },
      { depth: 0, name: 'banana', selected: false, type: 0, uri: '/banana' },
      { depth: 0, name: 'cherry', selected: false, type: 0, uri: '/cherry' },
    ],
  }
  let newState = state
  for (const key of keys) {
    newState = handleKeyDown(newState, false, key)
  }
  expect(newState.focusWord).toBe(expectedWord)
  expect(newState.focusedIndex).toBe(expectedIndex)
})

test('handleKeyDown - ignores handled keybindings', () => {
  const state = createDefaultState()
  const newState = handleKeyDown(state, true, 'b')
  expect(newState).toBe(state)
})
