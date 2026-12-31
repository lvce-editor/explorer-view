import type { ExplorerState } from '../ExplorerState/ExplorerState.ts'
import { refresh } from '../Refresh/Refresh.ts'
import { showOperationError } from '../ShowOperationError/ShowOperationError.ts'
import { VError } from '../VError/VError.ts'

/**
Resets the drag feedback and shows what the file system contains, because some of the files may have been moved or copied before the error.
*/
export const handleDropError = async (state: ExplorerState, error: unknown): Promise<ExplorerState> => {
  console.error(new VError(error, 'Failed to drop files'))
  const { root } = state
  const updated = root === '' ? state : await refresh(state)
  return showOperationError({ ...updated, dropTargets: [], movingUris: [] }, error)
}
