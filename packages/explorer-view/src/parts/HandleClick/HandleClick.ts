import type { ExplorerState } from '../ExplorerState/ExplorerState.ts'
import { cancelEditInternal } from '../CancelEditInternal/CancelEditInternal.ts'
import * as ExplorerEditingType from '../ExplorerEditingType/ExplorerEditingType.ts'
import * as FocusIndex from '../FocusIndex/FocusIndex.ts'
import * as GetClickFn from '../GetClickFn/GetClickFn.ts'

export const handleClick = async (state: ExplorerState, index: number, keepFocus = false): Promise<ExplorerState> => {
  const { editingIndex, editingType, items } = state
  if (index === -1) {
    return FocusIndex.focusIndex(state, -1)
  }
  if (!items[index]) {
    console.warn(`[explorer] dirent at index ${index} not found`, state)
    return state
  }

  const isCreating = editingIndex !== -1 && editingType !== ExplorerEditingType.Rename
  if (isCreating && index === editingIndex) {
    return state
  }

  const clickState = editingIndex === -1 ? state : await cancelEditInternal(state, keepFocus)
  const clickIndex = isCreating && index > editingIndex ? index - 1 : index
  const dirent = clickState.items[clickIndex]
  const clickFn = GetClickFn.getClickFn(dirent.type)
  return clickFn(clickState, dirent, clickIndex, keepFocus)
}
