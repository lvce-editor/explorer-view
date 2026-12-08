import type { ExplorerState } from '../ExplorerState/ExplorerState.ts'
import { focusIndex } from '../FocusIndex/FocusIndex.ts'

export const focusFirst = (state: ExplorerState): ExplorerState => {
  const { focusedIndex, items } = state
  if (focusedIndex === 0 || items.length === 0) {
    return state
  }
  return focusIndex(state, 0)
}
