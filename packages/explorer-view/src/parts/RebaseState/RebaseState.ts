import type { ExplorerItem } from '../ExplorerItem/ExplorerItem.ts'
import type { ExplorerState } from '../ExplorerState/ExplorerState.ts'
import * as DirentType from '../DirentType/DirentType.ts'
import { getExpandedDirents } from '../GetExpandedDirents/GetExpandedDirents.ts'
import { getIndex } from '../GetIndex/GetIndex.ts'
import { getPaths } from '../GetPaths/GetPaths.ts'
import { refresh } from '../Refresh/Refresh.ts'

const editingKeys: readonly string[] = [
  'editingErrorMessage',
  'editingIcon',
  'editingIndex',
  'editingSelectionEnd',
  'editingSelectionStart',
  'editingSessionId',
  'editingType',
  'editingValue',
  'focus',
]

const hasSameEdit = (a: ExplorerState, b: ExplorerState): boolean => {
  return a.editingIndex === b.editingIndex && a.editingSessionId === b.editingSessionId
}

// Newer values win, except for the files that the command itself was moving.
const mergeFields = (startState: ExplorerState, commandState: ExplorerState, currentState: ExplorerState): ExplorerState => {
  const start: Record<string, unknown> = { ...startState }
  const current: Record<string, unknown> = { ...currentState }
  const isEditUnchanged = hasSameEdit(startState, currentState)
  const changes = Object.entries(commandState).filter(([key, value]) => {
    if (value === start[key]) {
      return false
    }
    return key === 'movingUris' || (current[key] === start[key] && (isEditUnchanged || !editingKeys.includes(key)))
  })
  const merged: ExplorerState = { ...currentState, ...Object.fromEntries(changes) }
  if (merged.editingIndex === -1 && currentState.editingIndex !== -1) {
    return { ...merged, editingErrorMessage: '', editingValue: '' }
  }
  return merged
}

const getExpandedPaths = (state: ExplorerState): Set<string> => {
  const { items } = state
  return new Set(getPaths(getExpandedDirents(items)))
}

// Applies the folders that the command has opened and closed to the current items.
const mergeExpandedFolders = (
  startState: ExplorerState,
  commandState: ExplorerState,
  currentState: ExplorerState,
  mergedState: ExplorerState,
): ExplorerState => {
  const startPaths = getExpandedPaths(startState)
  const commandPaths = getExpandedPaths(commandState)
  const opened = commandPaths.difference(startPaths)
  const closed = startPaths.difference(commandPaths)
  const { expandedPaths, items } = currentState
  const mergeItem = (item: ExplorerItem): ExplorerItem => {
    if (opened.has(item.uri) && item.type === DirentType.Directory) {
      return { ...item, type: DirentType.DirectoryExpanded }
    }
    if (closed.has(item.uri) && item.type === DirentType.DirectoryExpanded) {
      return { ...item, type: DirentType.Directory }
    }
    return item
  }
  return {
    ...mergedState,
    expandedPaths: [...new Set(expandedPaths).union(opened).difference(closed)],
    items: items.map(mergeItem),
  }
}

const getFocusedUri = (state: ExplorerState): string => {
  const { focusedIndex, items } = state
  return items[focusedIndex]?.uri ?? ''
}

const restoreFocus = (state: ExplorerState, startState: ExplorerState, commandState: ExplorerState, currentState: ExplorerState): ExplorerState => {
  const { items } = state
  const focusState = currentState.focusedIndex === startState.focusedIndex ? commandState : currentState
  if (focusState.focusedIndex === -1) {
    return { ...state, focusedIndex: -1 }
  }
  const index = getIndex(items, getFocusedUri(focusState))
  return {
    ...state,
    focusedIndex: index === -1 ? Math.min(focusState.focusedIndex, items.length - 1) : index,
  }
}

/**
Applies the result of a command to a state that was changed by other commands
while the command was running, for example because it waited for a file system
provider. The result must not undo what happened in the meantime.
*/
export const rebaseState = async (startState: ExplorerState, commandState: ExplorerState, currentState: ExplorerState): Promise<ExplorerState> => {
  if (currentState === startState || commandState.root !== startState.root) {
    return commandState
  }
  if (commandState === startState || currentState.root !== startState.root) {
    return currentState
  }
  if (startState.editingIndex === -1 && commandState.editingIndex !== -1) {
    // An input that opens late would interrupt what is happening now.
    return currentState
  }
  const merged = mergeFields(startState, commandState, currentState)
  if (commandState.items === startState.items || currentState.items === startState.items) {
    return restoreFocus(merged, startState, commandState, currentState)
  }
  if (merged.editingIndex !== -1) {
    return { ...merged, focusedIndex: currentState.focusedIndex }
  }
  const updated = await refresh(mergeExpandedFolders(startState, commandState, currentState, merged))
  return restoreFocus(updated, startState, commandState, currentState)
}
