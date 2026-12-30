import type { ExplorerState } from '../ExplorerState/ExplorerState.ts'

/**
Shows that dropped items are being moved. The drop command resets this when it finishes.
*/
export const handleMoveStart = (state: ExplorerState, uris: readonly string[]): ExplorerState => {
  return {
    ...state,
    dropTargets: [],
    movingUris: uris,
  }
}
