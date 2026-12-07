import type { ExplorerState } from '../ExplorerState/ExplorerState.ts'
import type { MenuEntry } from '../MenuEntry/MenuEntry.ts'
import * as DirentType from '../DirentType/DirentType.ts'
import { getMenuEntries } from '../GetMenuEntries/GetMenuEntries.ts'

export const getContextMenuData = (
  state: ExplorerState,
): {
  readonly applicationId: string | undefined
  readonly context: { readonly isDirectory: boolean; readonly uri: string }
  readonly entries: readonly MenuEntry[]
} => {
  const { applicationId, focusedIndex, items, root } = state
  const item = items[focusedIndex]
  return {
    applicationId,
    context: {
      isDirectory: item?.type !== DirentType.File,
      uri: item?.uri || root,
    },
    entries: getMenuEntries(state),
  }
}
