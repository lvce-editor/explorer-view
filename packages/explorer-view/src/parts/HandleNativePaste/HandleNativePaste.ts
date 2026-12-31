import type { ExplorerState } from '../ExplorerState/ExplorerState.ts'
import { getDropHandler } from '../GetDropHandler/GetDropHandler.ts'
import { getClipboardItems } from '../GetDroppedItems/GetDroppedItems.ts'
import { handleDropError } from '../HandleDropError/HandleDropError.ts'
import * as HandlePaste from '../HandlePaste/HandlePaste.ts'
import * as HandlePasteCopy from '../HandlePasteCopy/HandlePasteCopy.ts'
import * as PlatformType from '../PlatformType/PlatformType.ts'

export const handleNativePaste = async (state: ExplorerState, itemIds: readonly number[]): Promise<ExplorerState> => {
  const { focusedIndex, isReadonly, platform } = state
  if (isReadonly) {
    return state
  }
  if (itemIds.length === 0) {
    return HandlePaste.handlePaste(state)
  }
  try {
    const isElectron = platform === PlatformType.Electron
    const { fileHandles, paths } = await getClipboardItems(itemIds, isElectron)
    if (isElectron) {
      const nativePaths = paths.filter(Boolean)
      if (nativePaths.length === 0) {
        return await HandlePaste.handlePaste(state)
      }
      return await HandlePasteCopy.handlePasteCopy(state, {
        files: nativePaths,
        source: 'gnomeCopiedFiles',
        type: 'copy',
      })
    }
    const handleDrop = getDropHandler(focusedIndex)
    return await handleDrop(state, fileHandles, paths, focusedIndex)
  } catch (error) {
    return handleDropError(state, error)
  }
}
