import { ViewletCommand } from '@lvce-editor/constants'
import * as ExplorerStates from '../ExplorerStates/ExplorerStates.ts'
import * as RendererProcess from '../RendererProcess/RendererProcess.ts'

// Leaves out css that the renderer process already has for this explorer.
// The css is kept when it differs from the css last sent, on the first render, and when the renderer process is not connected.
// Commands are returned in their original order.
export const filterUnchangedCss = (uid: number, commands: readonly any[], isFirstRender: boolean): readonly any[] => {
  const isConnected = RendererProcess.isConnected()
  const result: any[] = []
  for (const command of commands) {
    if (command[0] !== ViewletCommand.SetCss) {
      result.push(command)
      continue
    }
    if (!isConnected) {
      // Commands go to the renderer worker instead, so what the renderer process has is no longer known.
      ExplorerStates.clearRenderedCss(uid)
      result.push(command)
      continue
    }
    const css: string = command[2]
    if (!isFirstRender && ExplorerStates.getRenderedCss(uid) === css) {
      continue
    }
    // Recorded before the commands are sent. A failed send clears it in QueueRenderCommands.
    ExplorerStates.setRenderedCss(uid, css)
    result.push(command)
  }
  return result
}
