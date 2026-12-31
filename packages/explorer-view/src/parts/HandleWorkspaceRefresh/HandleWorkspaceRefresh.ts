import type { ExplorerState } from '../ExplorerState/ExplorerState.ts'
import { applyLateRefresh } from '../HandleLateRefresh/HandleLateRefresh.ts'
import { refresh } from '../Refresh/Refresh.ts'
import { isSlow } from '../WaitForPrevious/WaitForPrevious.ts'

/**
File changes wait for this command. When a folder takes long to read, the refresh finishes later so that it does not block saving or creating files.
*/
export const handleWorkspaceRefresh = async (state: ExplorerState): Promise<ExplorerState> => {
  const refreshed = refresh(state)
  if (await isSlow(refreshed)) {
    void applyLateRefresh(state, refreshed)
    return state
  }
  return refreshed
}
