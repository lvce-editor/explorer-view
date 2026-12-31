import type { ExplorerState } from '../ExplorerState/ExplorerState.ts'
import * as CommandCompletion from '../CommandCompletion/CommandCompletion.ts'
import { showErrorAlert } from '../ShowErrorAlert/ShowErrorAlert.ts'
import { VError } from '../VError/VError.ts'

const showError = async (error: unknown): Promise<void> => {
  try {
    const message = error instanceof Error ? error.message : String(error)
    await showErrorAlert(message.replaceAll('**', ''))
  } catch (dialogError) {
    console.error(new VError(dialogError, 'Failed to show explorer error'))
  }
}

/**
Shows an error without blocking later commands. Returns a new state, so that changes rendered while the command was running are reset.
*/
export const showOperationError = (state: ExplorerState, error: unknown): ExplorerState => {
  return CommandCompletion.set({ ...state }, showError(error))
}
