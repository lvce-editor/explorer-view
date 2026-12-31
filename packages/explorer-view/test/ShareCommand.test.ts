import { afterEach, beforeEach, expect, jest, test } from '@jest/globals'
import { shareCommand } from '../src/parts/ShareCommand/ShareCommand.ts'
import { maxDelay } from '../src/parts/WaitForPrevious/WaitForPrevious.ts'

beforeEach(() => {
  jest.useFakeTimers()
})

afterEach(() => {
  jest.useRealTimers()
})

const createCommand = (): {
  readonly command: (id: number) => Promise<void>
  readonly runs: readonly PromiseWithResolvers<void>[]
} => {
  const runs: PromiseWithResolvers<void>[] = []
  const command = shareCommand(() => {
    const run = Promise.withResolvers<void>()
    runs.push(run)
    return run.promise
  })
  return { command, runs }
}

const flush = (): Promise<void> => {
  return jest.advanceTimersByTimeAsync(0)
}

test('calls while the command is running share one following run', async () => {
  const { command, runs } = createCommand()
  const first = command(1)
  const others = Array.from({ length: 100 }, () => command(1))
  expect(runs).toHaveLength(1)

  runs[0].resolve()
  await first
  await flush()
  expect(runs).toHaveLength(2)

  runs[1].resolve()
  await Promise.all(others)
  expect(runs).toHaveLength(2)
})

test('a call does not share a run that started before it', async () => {
  const { command, runs } = createCommand()
  void command(1)
  const second = command(1)
  runs[0].resolve()
  await flush()

  const third = command(1)
  runs[1].resolve()
  await second
  await flush()
  expect(runs).toHaveLength(3)

  runs[2].resolve()
  await expect(third).resolves.toBeUndefined()
})

test('explorers do not share runs', () => {
  const { command, runs } = createCommand()
  void command(1)
  void command(2)
  expect(runs).toHaveLength(2)
})

test('a run that does not finish does not block the following run', async () => {
  const { command, runs } = createCommand()
  void command(1)
  const second = command(1)
  await jest.advanceTimersByTimeAsync(maxDelay)
  expect(runs).toHaveLength(2)

  runs[1].resolve()
  await expect(second).resolves.toBeUndefined()
})

test('an error does not affect the following run', async () => {
  const { command, runs } = createCommand()
  const first = command(1)
  const second = command(1)
  runs[0].reject(new Error('failed'))
  await expect(first).rejects.toThrow('failed')
  await flush()
  runs[1].resolve()
  await expect(second).resolves.toBeUndefined()

  void command(1)
  expect(runs).toHaveLength(3)
})
