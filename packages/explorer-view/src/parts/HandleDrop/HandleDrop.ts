import { DragAndDropWorker } from '@lvce-editor/rpc-registry'
import type { ExplorerState } from '../ExplorerState/ExplorerState.ts'
import * as CommandCompletion from '../CommandCompletion/CommandCompletion.ts'
import { getDropHandler } from '../GetDropHandler/GetDropHandler.ts'
import { getDroppedItemsByDropId } from '../GetDroppedItems/GetDroppedItems.ts'
import * as GetIndexFromPosition from '../GetIndexFromPosition/GetIndexFromPosition.ts'
import { getInternalDragPaths } from '../GetInternalDragPaths/GetInternalDragPaths.ts'
import { getNativeInternalDragPaths } from '../GetNativeInternalDragPaths/GetNativeInternalDragPaths.ts'
import * as PlatformType from '../PlatformType/PlatformType.ts'
import { showErrorAlert } from '../ShowErrorAlert/ShowErrorAlert.ts'
import { VError } from '../VError/VError.ts'

const clearDropTargets = (state: ExplorerState): ExplorerState => {
  const { dropTargets } = state
  if (dropTargets.length === 0) {
    return state
  }
  return {
    ...state,
    dropTargets: [],
  }
}

const showDropError = async (error: unknown): Promise<void> => {
  try {
    const message = error instanceof Error ? error.message : String(error)
    await showErrorAlert(message.replaceAll('**', ''))
  } catch (dialogError) {
    console.error(new VError(dialogError, 'Failed to show drop error'))
  }
}

const clearNativeDragPaths = (state: ExplorerState): ExplorerState => {
  const { nativeDragUris } = state
  if (nativeDragUris.length === 0) {
    return state
  }
  return {
    ...state,
    nativeDragUris: [],
  }
}

export const handleDrop = async (initialState: ExplorerState, x: number, y: number, dropId: number): Promise<ExplorerState> => {
  const { nativeDragUris } = initialState
  const state = clearNativeDragPaths(initialState)
  const { isReadonly, items, platform, root } = state
  try {
    if (isReadonly && root !== '') {
      await DragAndDropWorker.discardDrop(dropId)
      return clearDropTargets(state)
    }
    const isElectron = platform === PlatformType.Electron
    const { fileHandles, paths, uris } = await getDroppedItemsByDropId(dropId, isElectron)
    const index = GetIndexFromPosition.getIndexFromPosition(state, x, y)
    const fn = getDropHandler(index)
    const nativeInternalPaths = getNativeInternalDragPaths(nativeDragUris, paths)
    if (nativeInternalPaths.length > 0) {
      return await fn(state, [], nativeInternalPaths, index)
    }
    const internalPaths = getInternalDragPaths(items, uris)
    const droppedPaths = internalPaths.length > 0 ? internalPaths : paths
    const result = await fn(state, fileHandles, droppedPaths, index)
    return result
  } catch (error) {
    console.error(new VError(error, 'Failed to drop files'))
    // Always a new state, because the start of a move may already be rendered.
    return CommandCompletion.set({ ...state, dropTargets: [] }, showDropError(error))
  }
}
