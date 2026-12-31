/**
File system providers can take very long or never respond. Work that waits for
an earlier request continues after this time, so that one request cannot block
the explorer. It only affects the order, the earlier request is not cancelled.
*/
export const maxDelay = 1000

const isFinishedInTime = async (finished: Promise<boolean>): Promise<boolean> => {
  const { promise, resolve } = Promise.withResolvers<boolean>()
  const timer = setTimeout(resolve, maxDelay, false)
  try {
    return await Promise.race([finished, promise])
  } finally {
    clearTimeout(timer)
  }
}

const isFinished = async (previous: Promise<unknown>): Promise<boolean> => {
  try {
    await previous
  } catch {
    // The error is handled by whoever started the previous work.
  }
  return true
}

/**
Waits until the previous work has finished, or until it is slow and `tryOvertake` allows to continue without it.
*/
export const waitForPrevious = async (previous: Promise<unknown>, tryOvertake: () => boolean = (): boolean => true): Promise<void> => {
  const finished = isFinished(previous)
  while (!(await isFinishedInTime(finished))) {
    if (tryOvertake()) {
      return
    }
  }
}

/**
Whether the promise is still pending after the time that others wait for it.
*/
export const isSlow = async (promise: Promise<unknown>): Promise<boolean> => {
  return !(await isFinishedInTime(isFinished(promise)))
}
