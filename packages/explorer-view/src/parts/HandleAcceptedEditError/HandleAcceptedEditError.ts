import type { ExplorerState } from '../ExplorerState/ExplorerState.ts'
import { cancelEditInternal } from '../CancelEditInternal/CancelEditInternal.ts'
import { refresh } from '../Refresh/Refresh.ts'
import { showOperationError } from '../ShowOperationError/ShowOperationError.ts'

/**
The file was created or renamed, but its folder cannot be read. Trying again would fail because the file already exists, so the input is closed.
*/
export const handleAcceptedEditError = async (state: ExplorerState, error: unknown): Promise<ExplorerState> => {
  const updated = await refresh(await cancelEditInternal(state, true))
  return showOperationError(updated, error)
}
