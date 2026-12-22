import { ViewletCommand } from '@lvce-editor/constants'
import * as RendererProcess from '../RendererProcess/RendererProcess.ts'

export const queueRenderCommands = async (uid: number, commands: readonly any[]): Promise<readonly any[]> => {
  if (!RendererProcess.isConnected()) {
    return commands
  }
  const rendererWorkerCommands = commands.filter((command) => command[0] === ViewletCommand.SetFocusContext)
  const rendererProcessCommands = commands.filter((command) => command[0] !== ViewletCommand.SetFocusContext)
  if (rendererProcessCommands.length === 0) {
    return rendererWorkerCommands
  }
  const transactionId = await RendererProcess.invoke('Viewlet.queueCommands', uid, rendererProcessCommands)
  return [['Viewlet.commitPending', uid, transactionId], ...rendererWorkerCommands]
}
