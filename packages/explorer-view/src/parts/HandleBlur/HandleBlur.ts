import type { ExplorerState } from '../ExplorerState/ExplorerState.ts'
import * as FocusId from '../FocusId/FocusId.ts'

export const handleBlur = (state: ExplorerState): Promise<ExplorerState> => {
  const { isContextMenuOpen, items } = state
  // A blur caused by opening the context menu keeps the selection, so the menu action applies to every selected item.
  // The focused index stays the same, but focus is removed.
  const newItems = isContextMenuOpen
    ? items
    : items.map((item) => {
        return {
          ...item,
          selected: false,
        }
      })
  return Promise.resolve({
    ...state,
    focus: FocusId.None,
    focused: false,
    isContextMenuOpen: false,
    items: newItems,
  })
}
