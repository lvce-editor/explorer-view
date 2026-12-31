import type { ExplorerItem } from '../ExplorerItem/ExplorerItem.ts'
import type { ExplorerState } from '../ExplorerState/ExplorerState.ts'
import type { FileOperation } from '../FileOperation/FileOperation.ts'
import type { NativeFilesResult } from '../NativeFilesResult/NativeFilesResult.ts'
import * as AdjustScrollAfterPaste from '../AdjustScrollAfterPaste/AdjustScrollAfterPaste.ts'
import * as ApplyFileOperations from '../ApplyFileOperations/ApplyFileOperations.ts'
import * as FileOperationType from '../FileOperationType/FileOperationType.ts'
import * as FileSystem from '../FileSystem/FileSystem.ts'
import { getIndex } from '../GetIndex/GetIndex.ts'
import { isFolder } from '../IsFolder/IsFolder.ts'
import { getBaseName, join2 } from '../Path/Path.ts'
import { refresh } from '../Refresh/Refresh.ts'
import { showOperationError } from '../ShowOperationError/ShowOperationError.ts'

// Cut items can be hidden inside of a collapsed folder by now.
const getIsFolder = async (items: readonly ExplorerItem[], uri: string, applicationId?: string): Promise<boolean> => {
  try {
    const item = items.find((item) => item.uri === uri)
    return isFolder(item ? item.type : await FileSystem.stat(uri, applicationId))
  } catch {
    return false
  }
}

const getOperations = async (
  toUri: string,
  files: readonly string[],
  items: readonly ExplorerItem[],
  applicationId?: string,
): Promise<readonly FileOperation[]> => {
  const operations: FileOperation[] = []
  for (const file of files) {
    const baseName = getBaseName('/', file)
    const newUri = join2(toUri, baseName)
    operations.push({
      from: file,
      isFolder: await getIsFolder(items, file, applicationId),
      path: newUri,
      type: FileOperationType.Rename,
    })
  }
  return operations
}

const getTargetUri = (root: string, items: readonly ExplorerItem[], index: number): string => {
  if (index === -1) {
    return root
  }
  return items[index].uri
}

export const handlePasteCut = async (state: ExplorerState, nativeFiles: NativeFilesResult): Promise<ExplorerState> => {
  const { applicationId } = state
  const { focusedIndex, items, pathSeparator, root } = state
  // TODO root is not necessrily target uri
  const targetUri = getTargetUri(root, items, focusedIndex)
  const operations = await getOperations(targetUri, nativeFiles.files, items, applicationId)
  const errorMessage = await ApplyFileOperations.applyFileOperations(operations, applicationId)

  // Refresh the state after cut operations
  const latestState = await refresh(state)
  if (errorMessage) {
    // The files are still cut, so that pasting can be tried again.
    return showOperationError(latestState, errorMessage)
  }

  // Focus on the first pasted file and adjust scroll position
  if (nativeFiles.files.length > 0) {
    const firstPastedFile = nativeFiles.files[0]
    const targetPath = `${root}${pathSeparator}${getBaseName(pathSeparator, firstPastedFile)}`
    const pastedFileIndex = getIndex(latestState.items, targetPath)
    if (pastedFileIndex !== -1) {
      const adjustedState = AdjustScrollAfterPaste.adjustScrollAfterPaste(latestState, pastedFileIndex)
      return {
        ...adjustedState,
        cutItems: [],
        pasteShouldMove: false,
      }
    }
  }

  return {
    ...latestState,
    cutItems: [],
    pasteShouldMove: false,
  }
}
