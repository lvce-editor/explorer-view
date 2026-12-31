import { waitForPrevious } from '../WaitForPrevious/WaitForPrevious.ts'

/**
Calls that arrive while the command is running share one following run. For
example writing a hundred files at once needs one or two refreshes instead of a
hundred that all have to be merged. Every call still waits for a run that started
after it, so that it includes the latest changes.
*/
export const shareCommand = (command: (id: number) => Promise<void>): ((id: number) => Promise<void>) => {
  const running = new Map<number, Promise<void>>()
  const following = new Map<number, Promise<void>>()

  const run = async (id: number): Promise<void> => {
    const current = command(id)
    running.set(id, current)
    try {
      await current
    } finally {
      if (running.get(id) === current) {
        running.delete(id)
      }
    }
  }

  const runAfter = async (id: number, previous: Promise<void>): Promise<void> => {
    await waitForPrevious(previous)
    following.delete(id)
    await run(id)
  }

  return (id) => {
    const previous = running.get(id)
    if (!previous) {
      return run(id)
    }
    const next = following.get(id) ?? runAfter(id, previous)
    following.set(id, next)
    return next
  }
}
