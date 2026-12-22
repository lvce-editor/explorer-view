import { ViewletCommand } from '@lvce-editor/constants'
import * as RendererProcess from '../RendererProcess/RendererProcess.ts'

// These depend on what renderer worker does with other views, so they are applied when renderer worker commits them.
const focusCommands: ReadonlySet<string> = new Set([
  ViewletCommand.FocusElementByName,
  ViewletCommand.FocusSelector,
  ViewletCommand.SetFocusContext,
  'Viewlet.focusSelectorAfterRender',
])

const isFocusCommand = (command: readonly any[]): boolean => {
  return focusCommands.has(command[0])
}

export const queueRenderCommands = async (uid: number, commands: readonly any[], isFirstRender: boolean): Promise<readonly any[]> => {
  if (!RendererProcess.isConnected()) {
    return commands
  }
  const rendererWorkerCommands = commands.filter((command) => command[0] === ViewletCommand.SetFocusContext)
  const rendererProcessCommands = commands.filter((command) => command[0] !== ViewletCommand.SetFocusContext)
  if (rendererProcessCommands.length === 0) {
    return rendererWorkerCommands
  }
  const applyIfMounted = !isFirstRender && !commands.some(isFocusCommand)
  const transactionId = await RendererProcess.invoke('Viewlet.queueCommands', uid, rendererProcessCommands, applyIfMounted)
  if (transactionId === 0) {
    // Already applied, or applied together with an earlier batch that is waiting for its commit.
    return rendererWorkerCommands
  }
  return [['Viewlet.commitPending', uid, transactionId], ...rendererWorkerCommands]
}
