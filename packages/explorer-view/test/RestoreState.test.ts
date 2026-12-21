import { test, expect } from '@jest/globals'
import { restoreState } from '../src/parts/RestoreState/RestoreState.ts'

test('restoreState returns default state when savedState is null', () => {
  const result = restoreState(null)
  expect(result).toStrictEqual({
    deltaY: 0,
    minLineY: 0,
    root: '',
  })
})

test('restoreState returns default state when savedState is undefined', () => {
  const result = restoreState(undefined)
  expect(result).toStrictEqual({
    deltaY: 0,
    minLineY: 0,
    root: '',
  })
})

test('restoreState returns correct state with valid input', () => {
  const savedState = {
    deltaY: 50,
    minLineY: 100,
    root: 'file:///test/path',
  }
  const result = restoreState(savedState)
  expect(result).toStrictEqual({
    deltaY: 50,
    minLineY: 100,
    root: 'file:///test/path',
  })
})

test('restoreState handles partial state with missing properties', () => {
  const savedState = {
    root: 'file:///test/path',
  }
  const result = restoreState(savedState)
  expect(result).toStrictEqual({
    deltaY: 0,
    minLineY: 0,
    root: 'file:///test/path',
  })
})

test('restoreState ignores the legacy workspace path property', () => {
  const result = restoreState({ workspacePath: '/test/path' })

  expect(result).toStrictEqual({
    deltaY: 0,
    minLineY: 0,
    root: '',
  })
})

test('restoreState ignores a root that is not a uri', () => {
  const result = restoreState({ root: '/test/path' })

  expect(result).toStrictEqual({
    deltaY: 0,
    minLineY: 0,
    root: '',
  })
})

test('restoreState handles invalid property types', () => {
  const savedState = {
    deltaY: true,
    minLineY: '100',
    root: 123,
  }
  const result = restoreState(savedState)
  expect(result).toStrictEqual({
    deltaY: 0,
    minLineY: 0,
    root: '',
  })
})

test('restoreState handles non-object input', () => {
  const result = restoreState('invalid')
  expect(result).toStrictEqual({
    deltaY: 0,
    minLineY: 0,
    root: '',
  })
})
