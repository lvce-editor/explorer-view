import type { ExplorerState } from '../ExplorerState/ExplorerState.ts'
import * as DirentType from '../DirentType/DirentType.ts'
import * as GetChildDirents from '../GetChildDirents/GetChildDirents.ts'

export const expandAll = async (state: ExplorerState): Promise<ExplorerState> => {
  const { applicationId, excluded, focusedIndex, items, pathSeparator, root } = state
  if (focusedIndex === -1) {
    return state
  }
  const { depth } = items[focusedIndex]
  const newDirents = [...items]
  // TODO fetch child dirents in parallel
  for (const dirent of items) {
    if (dirent.depth !== depth || dirent.type !== DirentType.Directory) {
      continue
    }
    // TODO expand
    // TODO avoid mutating state here
    // @ts-expect-error Legacy directory expansion mutates readonly items.
    dirent.type = DirentType.DirectoryExpanding
    // TODO handle error
    // TODO race condition
    const childDirents = await GetChildDirents.getChildDirents(pathSeparator, dirent.uri, dirent.depth, excluded, root, applicationId)
    const newIndex = newDirents.indexOf(dirent)
    if (newIndex === -1) {
      continue
    }
    newDirents.splice(newIndex + 1, 0, ...childDirents)
    // TODO avoid mutating state here
    // @ts-expect-error Legacy directory expansion mutates readonly items.
    dirent.type = DirentType.DirectoryExpanded
    // await expand(state, dirent.index)
  }
  return {
    // eslint-disable-next-line virtual-dom/no-stale-state-after-await -- explorer commands return the next state derived from their input state; the command wrapper commits it
    ...state,
    items: newDirents,
  }
}
