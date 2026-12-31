import { ViewletCommand } from '@lvce-editor/constants'
import * as ExplorerStates from '../ExplorerStates/ExplorerStates.ts'
import * as RendererProcess from '../RendererProcess/RendererProcess.ts'

// Focus depends on what renderer worker does with other views, so it is applied when renderer worker commits it.
const isFocusCommand = (command: readonly any[]): boolean => String(command[0]).toLowerCase().includes('focus')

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
  let transactionId: number
  try {
    transactionId = await RendererProcess.invoke('Viewlet.queueCommands', uid, rendererProcessCommands, applyIfMounted)
  } catch (error) {
    // The renderer process did not receive the css, so the next render must send it again.
    ExplorerStates.clearRenderedCss(uid)
    throw error
  }
  if (transactionId === 0) {
    // Already applied, or applied together with an earlier batch that is waiting for its commit.
    return rendererWorkerCommands
  }
  return [['Viewlet.commitPending', uid, transactionId], ...rendererWorkerCommands]
}
