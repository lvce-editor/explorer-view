import type { ExplorerState } from '../ExplorerState/ExplorerState.ts'
import * as DirentType from '../DirentType/DirentType.ts'
import * as GetChildDirentsRecursively from '../GetChildDirentsRecursively/GetChildDirentsRecursively.ts'
import * as GetParentEndIndex from '../GetParentEndIndex/GetParentEndIndex.ts'
import { showOperationError } from '../ShowOperationError/ShowOperationError.ts'

const expandFolder = async (state: ExplorerState, onChildError: (error: unknown) => void): Promise<ExplorerState> => {
  const { applicationId } = state
  const { excluded, focusedIndex, items, pathSeparator, root } = state
  const dirent =
    focusedIndex < 0
      ? {
          depth: 0,
          type: DirentType.Directory,
          uri: root,
        }
      : items[focusedIndex]
  if (!dirent || ![DirentType.Directory, DirentType.DirectoryExpanding, DirentType.DirectoryExpanded].includes(dirent.type)) {
    return state
  }
  // TODO race condition: what if folder is being collapse while it is recursively expanding?
  // TODO race condition: what if folder is being deleted while it is recursively expanding?
  // TODO race condition: what if a new file/folder is created while the folder is recursively expanding?
  // @ts-expect-error Root traversal uses a partial explorer item.
  const childDirents = await GetChildDirentsRecursively.getChildDirentsRecursively(dirent, pathSeparator, excluded, root, applicationId, onChildError)
  const startIndex = focusedIndex
  if (focusedIndex >= 0) {
    const endIndex = GetParentEndIndex.getParentEndIndex(items, focusedIndex)
    const newDirents = [...items.slice(0, startIndex), ...childDirents, ...items.slice(endIndex)]
    return {
      // eslint-disable-next-line virtual-dom/no-stale-state-after-await -- explorer commands return the next state derived from their input state; the command wrapper commits it
      ...state,
      items: newDirents,
    }
  }
  const newDirents = childDirents.slice(1)
  return {
    // eslint-disable-next-line virtual-dom/no-stale-state-after-await -- explorer commands return the next state derived from their input state; the command wrapper commits it
    ...state,
    items: newDirents,
  }
}

export const expandRecursively = async (state: ExplorerState): Promise<ExplorerState> => {
  const errors: unknown[] = []
  try {
    const newState = await expandFolder(state, (error) => {
      errors.push(error)
    })
    return errors.length === 0 ? newState : showOperationError(newState, errors[0])
  } catch (error) {
    return showOperationError(state, error)
  }
}
