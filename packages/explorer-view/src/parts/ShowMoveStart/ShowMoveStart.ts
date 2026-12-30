import { RendererWorker } from '@lvce-editor/rpc-registry'

/**
Renders the start of a move while the drop command is still running.
*/
export const showMoveStart = async (uid: number, uris: readonly string[]): Promise<void> => {
  try {
    await RendererWorker.invoke('Viewlet.executeViewletCommand', uid, 'handleMoveStart', uris)
  } catch {
    // The feedback is optional and must not prevent the move.
  }
}
