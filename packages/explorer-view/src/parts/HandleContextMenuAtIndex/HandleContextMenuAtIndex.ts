import type { ExplorerState } from '../ExplorerState/ExplorerState.ts'
import * as Assert from '../Assert/Assert.ts'
import * as ContextMenu from '../ContextMenu/ContextMenu.ts'
import * as ExplorerStates from '../ExplorerStates/ExplorerStates.ts'
import * as MenuEntryId from '../MenuEntryId/MenuEntryId.ts'

export const handleContextMenuAtIndex = async (state: ExplorerState, index: number, x: number, y: number): Promise<ExplorerState> => {
  Assert.number(x)
  Assert.number(y)
  const { focusedIndex, items, uid } = state
  const contextMenuItem = items[index]
  const newItems =
    contextMenuItem && index !== focusedIndex && !contextMenuItem.selected
      ? items.map((item) => ({
          ...item,
          selected: false,
        }))
      : items
  const newState: ExplorerState = {
    ...state,
    focused: false,
    focusedIndex: index,
    // Moving focus into the menu blurs the list; that blur must keep the selection.
    isContextMenuOpen: true,
    items: newItems,
  }
  ExplorerStates.set(uid, state, newState)
  await ContextMenu.show2(uid, MenuEntryId.Explorer, x, y, {
    menuId: MenuEntryId.Explorer,
  })
  return newState
}
