import * as ApplyRender from '../ApplyRender/ApplyRender.ts'
import * as Diff from '../Diff/Diff.ts'
import * as ExplorerStates from '../ExplorerStates/ExplorerStates.ts'
import * as QueueRenderCommands from '../QueueRenderCommands/QueueRenderCommands.ts'

export const render2 = async (uid: number, _diffResult: readonly number[]): Promise<readonly any[]> => {
  const { newState, oldState, scheduledState } = ExplorerStates.get(uid)
  const diffResult = Diff.diff(oldState, scheduledState)
  ExplorerStates.set(uid, scheduledState, newState, scheduledState)
  const commands = ApplyRender.applyRender(oldState, scheduledState, diffResult)
  return QueueRenderCommands.queueRenderCommands(uid, commands, oldState.initial)
}
