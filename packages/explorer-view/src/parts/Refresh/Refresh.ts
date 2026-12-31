import type { ExplorerState } from '../ExplorerState/ExplorerState.ts'
import { cancelEditInternal } from '../CancelEditInternal/CancelEditInternal.ts'
import { getExpandedDirents } from '../GetExpandedDirents/GetExpandedDirents.ts'
import * as GetGitIgnoredUris from '../GetGitIgnoredUris/GetGitIgnoredUris.ts'
import { getKnownDirents } from '../GetKnownDirents/GetKnownDirents.ts'
import { getPathDirentsMap } from '../GetPathDirentsMap/GetPathDirentsMap.ts'
import { getPaths } from '../GetPaths/GetPaths.ts'
import { getProtoMap } from '../GetProtoMap/GetProtoMap.ts'
import { isMissingError } from '../IsMissingError/IsMissingError.ts'
import { loadContent } from '../LoadContent/LoadContent.ts'
import { showOperationError } from '../ShowOperationError/ShowOperationError.ts'
import { sortPathDirentsMap } from '../SortPathDirentsMap/SortPathDirentsMap.ts'

interface RefreshResult {
  readonly error: unknown
  readonly state: ExplorerState
}

const refreshWithError = async (state: ExplorerState): Promise<RefreshResult> => {
  const { applicationId, hasError } = state
  if (hasError) {
    return { error: undefined, state: await loadContent(state, undefined) }
  }
  const {
    excluded,
    expandedPaths: preservedExpandedPaths,
    focusedIndex,
    gitIgnoreDecorations,
    items,
    pathSeparator,
    preserveExpandState,
    root,
  } = state
  const legacyExpandedPaths = getPaths(getExpandedDirents(items))
  const expandedPaths = preserveExpandState ? preservedExpandedPaths : legacyExpandedPaths
  const allPaths = [root, ...expandedPaths]
  const errors: Record<string, unknown> = Object.create(null)
  const pathToDirents = await getPathDirentsMap(allPaths, { applicationId, errors, refresh: true })
  // Folders that cannot be read right now keep their items. Folders that were deleted do not.
  const failures = Object.entries(errors).filter(([, error]) => !isMissingError(error))
  for (const [path] of failures) {
    const knownDirents = getKnownDirents(items, root, path)
    if (knownDirents.length > 0) {
      pathToDirents[path] = knownDirents
    }
  }
  const sortedPathDirents = sortPathDirentsMap(pathToDirents)
  const newItems = getProtoMap(root, sortedPathDirents, expandedPaths, excluded)
  let newFocusedIndex = focusedIndex
  if (focusedIndex >= newItems.length) {
    newFocusedIndex = newItems.length - 1
  }
  const sourceControlIgnoredUris = await GetGitIgnoredUris.getGitIgnoredUris(root, newItems, pathSeparator, gitIgnoreDecorations, applicationId)
  const failure = failures.find(([path]) => path === root || newItems.some((item) => item.uri === path))
  return {
    error: failure?.[1],
    state: {
      // eslint-disable-next-line virtual-dom/no-stale-state-after-await -- explorer commands return the next state derived from their input state; the command wrapper commits it
      ...state,
      directoryPreload: undefined,
      focusedIndex: newFocusedIndex,
      items: newItems,
      sourceControlIgnoredUris,
    },
  }
}

export const refresh = async (state: ExplorerState): Promise<ExplorerState> => {
  const { state: newState } = await refreshWithError(state)
  return newState
}

export const refreshExplorer = async (state: ExplorerState): Promise<ExplorerState> => {
  const { editingIndex } = state
  const stateWithoutEdit = editingIndex === -1 ? state : await cancelEditInternal(state, true)
  const { error, state: newState } = await refreshWithError(stateWithoutEdit)
  return error === undefined ? newState : showOperationError(newState, error)
}
