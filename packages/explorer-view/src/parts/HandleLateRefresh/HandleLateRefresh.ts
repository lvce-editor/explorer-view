import { RendererWorker } from '@lvce-editor/rpc-registry'
import type { ExplorerState } from '../ExplorerState/ExplorerState.ts'
import { rebaseState } from '../RebaseState/RebaseState.ts'

interface LateRefresh {
  readonly result: ExplorerState
  readonly startState: ExplorerState
}

const lateRefreshes = new Map<number, readonly LateRefresh[]>()

/**
Displays the result of a refresh once it is available, for a caller that does not wait for it.
*/
export const applyLateRefresh = async (startState: ExplorerState, refreshed: Promise<ExplorerState>): Promise<void> => {
  const { uid } = startState
  try {
    const result = await refreshed
    lateRefreshes.set(uid, [...(lateRefreshes.get(uid) ?? []), { result, startState }])
    await RendererWorker.invoke('Viewlet.executeViewletCommand', uid, 'handleLateRefresh')
  } catch {
    // The explorer may be closed by now.
    lateRefreshes.delete(uid)
  }
}

export const handleLateRefresh = async (state: ExplorerState): Promise<ExplorerState> => {
  const { uid } = state
  const latest = lateRefreshes.get(uid)?.at(-1)
  lateRefreshes.delete(uid)
  return latest ? rebaseState(latest.startState, latest.result, state) : state
}
