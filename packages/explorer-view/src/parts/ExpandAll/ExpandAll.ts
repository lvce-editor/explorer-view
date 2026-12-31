import type { ExplorerState } from '../ExplorerState/ExplorerState.ts'
import * as DirentType from '../DirentType/DirentType.ts'
import * as GetChildDirents from '../GetChildDirents/GetChildDirents.ts'
import { showOperationError } from '../ShowOperationError/ShowOperationError.ts'

export const expandAll = async (state: ExplorerState): Promise<ExplorerState> => {
  const { applicationId, excluded, focusedIndex, items, pathSeparator, root } = state
  const focusedItem = items[focusedIndex]
  if (!focusedItem) {
    return state
  }
  const { depth } = focusedItem
  const newDirents = [...items]
  const errors: unknown[] = []
  // TODO fetch child dirents in parallel
  for (const dirent of items) {
    if (dirent.depth !== depth || dirent.type !== DirentType.Directory) {
      continue
    }
    try {
      const childDirents = await GetChildDirents.getChildDirents(pathSeparator, dirent.uri, dirent.depth, excluded, root, applicationId)
      newDirents.splice(newDirents.indexOf(dirent), 1, { ...dirent, type: DirentType.DirectoryExpanded }, ...childDirents)
    } catch (error) {
      // The other folders can still be expanded.
      errors.push(error)
    }
  }
  const newState: ExplorerState = {
    // eslint-disable-next-line virtual-dom/no-stale-state-after-await -- explorer commands return the next state derived from their input state; the command wrapper commits it
    ...state,
    items: newDirents,
  }
  return errors.length === 0 ? newState : showOperationError(newState, errors[0])
}
