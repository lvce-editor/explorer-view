import type { ExplorerState } from '../ExplorerState/ExplorerState.ts'
import type { NativeFilesResult } from '../NativeFilesResult/NativeFilesResult.ts'
import type { RawDirent } from '../RawDirent/RawDirent.ts'
import * as AdjustScrollAfterPaste from '../AdjustScrollAfterPaste/AdjustScrollAfterPaste.ts'
import * as ApplyFileOperations from '../ApplyFileOperations/ApplyFileOperations.ts'
import * as FileSystem from '../FileSystem/FileSystem.ts'
import { getFileOperationsCopy } from '../GetFileOperationsCopy/GetFileOperationsCopy.ts'
import { getIndex } from '../GetIndex/GetIndex.ts'
import { getPasteCopyTargetUri } from '../GetPasteCopyTargetUri/GetPasteCopyTargetUri.ts'
import * as Path from '../Path/Path.ts'
import { refresh } from '../Refresh/Refresh.ts'
import { sanitizeDirents } from '../SanitizeDirents/SanitizeDirents.ts'
import { showOperationError } from '../ShowOperationError/ShowOperationError.ts'

export const handlePasteCopy = async (state: ExplorerState, nativeFiles: NativeFilesResult): Promise<ExplorerState> => {
  const { applicationId } = state
  // TODO handle pasting files into nested folder
  // TODO handle pasting files into symlink
  // TODO handle pasting files into broken symlink
  // TODO handle pasting files into hardlink
  // TODO what if folder is big and it takes a long time

  // TODO use file operations and bulk edit
  const { focusedIndex, items, pathSeparator, root } = state
  const targetUri = getPasteCopyTargetUri(items, focusedIndex, root, pathSeparator, nativeFiles.files)
  let targetDirents: readonly RawDirent[]
  try {
    targetDirents = sanitizeDirents(await FileSystem.readDirWithFileTypes(targetUri, applicationId))
  } catch (error) {
    return showOperationError(state, error)
  }
  const existingUris = targetDirents.map((dirent) => Path.join2(targetUri, dirent.name))
  const operations = getFileOperationsCopy(targetUri, existingUris, nativeFiles.files)
  const errorMessage = await ApplyFileOperations.applyFileOperations(operations, applicationId)

  // TODO use refreshExplorer with the paths that have been affected by file operations
  // TODO only update folder at which level it changed
  const latestState = await refresh(state)
  if (errorMessage) {
    return showOperationError(latestState, errorMessage)
  }

  // Focus on the first newly created file and adjust scroll position
  const newFilePaths = operations.map((operation) => operation.path)
  if (newFilePaths.length > 0) {
    const firstNewFilePath = newFilePaths[0]
    const newFileIndex = getIndex(latestState.items, firstNewFilePath)
    if (newFileIndex !== -1) {
      const adjustedState = AdjustScrollAfterPaste.adjustScrollAfterPaste(latestState, newFileIndex)
      return {
        ...adjustedState,
        pasteShouldMove: false,
      }
    }
  }
  // If there are no items, ensure focusedIndex is 0
  if (latestState.items.length === 0) {
    return {
      ...latestState,
      focusedIndex: 0,
      pasteShouldMove: false,
    }
  }
  return {
    ...latestState,
    pasteShouldMove: false,
  }
}
