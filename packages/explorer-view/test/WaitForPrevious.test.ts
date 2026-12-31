import { afterEach, beforeEach, expect, jest, test } from '@jest/globals'
import { isSlow, maxDelay, waitForPrevious } from '../src/parts/WaitForPrevious/WaitForPrevious.ts'

beforeEach(() => {
  jest.useFakeTimers()
})

afterEach(() => {
  jest.useRealTimers()
})

test('continues when the previous work has finished', async () => {
  await waitForPrevious(Promise.resolve())
  expect(jest.getTimerCount()).toBe(0)
})

test('continues when the previous work has failed', async () => {
  await waitForPrevious(Promise.reject(new Error('oops')))
  expect(jest.getTimerCount()).toBe(0)
})

test('continues without work that does not finish', async () => {
  const waiting = waitForPrevious(Promise.withResolvers<void>().promise)
  await jest.advanceTimersByTimeAsync(maxDelay)
  await expect(waiting).resolves.toBeUndefined()
})

test('keeps waiting while the previous work cannot be overtaken', async () => {
  const { promise, resolve } = Promise.withResolvers<void>()
  const tryOvertake = jest.fn(() => false)
  let isDone = false
  const wait = async (): Promise<void> => {
    await waitForPrevious(promise, tryOvertake)
    isDone = true
  }
  const waiting = wait()
  await jest.advanceTimersByTimeAsync(maxDelay * 3)
  expect(tryOvertake).toHaveBeenCalledTimes(3)
  expect(isDone).toBe(false)
  resolve()
  await waiting
  expect(isDone).toBe(true)
})

test('isSlow', async () => {
  await expect(isSlow(Promise.resolve())).resolves.toBe(false)
  const slow = isSlow(Promise.withResolvers<void>().promise)
  await jest.advanceTimersByTimeAsync(maxDelay)
  await expect(slow).resolves.toBe(true)
})
