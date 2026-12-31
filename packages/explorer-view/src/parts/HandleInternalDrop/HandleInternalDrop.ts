import type { ExplorerItem } from '../ExplorerItem/ExplorerItem.ts'
import type { ExplorerState } from '../ExplorerState/ExplorerState.ts'
import type { FileRename } from '../FileRename/FileRename.ts'
import * as DirentType from '../DirentType/DirentType.ts'
import * as ExplorerStrings from '../ExplorerStrings/ExplorerStrings.ts'
import { renameWithEdits } from '../FileRenameEdits/FileRenameEdits.ts'
import * as FileSystem from '../FileSystem/FileSystem.ts'
import { handleDropError } from '../HandleDropError/HandleDropError.ts'
import { isFolder } from '../IsFolder/IsFolder.ts'
import * as Path from '../Path/Path.ts'
import * as Refresh from '../Refresh/Refresh.ts'
import { showMoveStart } from '../ShowMoveStart/ShowMoveStart.ts'

const isDirectory = (item: ExplorerItem): boolean => {
  return isFolder(item.type)
}

const isDescendant = (path: string, parentPath: string, pathSeparator: string): boolean => {
  const prefix = parentPath.endsWith(pathSeparator) ? parentPath : `${parentPath}${pathSeparator}`
  return path.startsWith(prefix)
}

const join = (parentPath: string, name: string, pathSeparator: string): string => {
  if (parentPath.endsWith(pathSeparator)) {
    return `${parentPath}${name}`
  }
  return `${parentPath}${pathSeparator}${name}`
}

const getTargetFolder = (state: ExplorerState, index: number): string => {
  const { items, pathSeparator, root } = state
  if (index === -1) {
    return root
  }
  const item = items[index]
  if (!item) {
    throw new Error('Drop target does not exist')
  }
  if (isDirectory(item)) {
    return item.uri
  }
  if (item.type === DirentType.File) {
    return Path.dirname(pathSeparator, item.uri)
  }
  throw new Error('Drop target is not a file or folder')
}

const getTopLevelSourcePaths = (sourcePaths: readonly string[], pathSeparator: string): readonly string[] => {
  const uniquePaths = [...new Set(sourcePaths)]
  return uniquePaths.filter((path) => uniquePaths.every((otherPath) => otherPath === path || !isDescendant(path, otherPath, pathSeparator)))
}

// The items of a collapsed folder are not displayed, but must not be replaced either.
const getExistingPaths = async (state: ExplorerState, targetFolder: string): Promise<ReadonlySet<string>> => {
  const { applicationId, items, pathSeparator } = state
  const visiblePaths = items.map((item) => item.uri)
  const targetItem = items.find((item) => item.uri === targetFolder)
  if (!targetItem || targetItem.type === DirentType.DirectoryExpanded) {
    return new Set(visiblePaths)
  }
  const dirents = await FileSystem.readDirectoryCached(targetFolder, applicationId)
  return new Set([...visiblePaths, ...dirents.map((dirent) => join(targetFolder, dirent.name, pathSeparator))])
}

const getMoveOperations = (
  state: ExplorerState,
  sourcePaths: readonly string[],
  targetFolder: string,
  existingPaths: ReadonlySet<string>,
): readonly FileRename[] => {
  const { items, pathSeparator } = state
  const itemByPath = new Map(items.map((item) => [item.uri, item]))
  const destinationPaths = new Set<string>()
  const operations: FileRename[] = []
  for (const sourcePath of getTopLevelSourcePaths(sourcePaths, pathSeparator)) {
    const sourceItem = itemByPath.get(sourcePath)
    if (!sourceItem) {
      throw new Error(`Dragged item no longer exists: ${sourcePath}`)
    }
    if (sourcePath === targetFolder) {
      continue
    }
    if (isDirectory(sourceItem) && isDescendant(targetFolder, sourcePath, pathSeparator)) {
      throw new Error(ExplorerStrings.cannotMoveFolderIntoSubfolderOfItself(sourceItem.name))
    }
    const destinationPath = join(targetFolder, sourceItem.name, pathSeparator)
    if (destinationPath === sourcePath) {
      continue
    }
    if (destinationPaths.has(destinationPath) || existingPaths.has(destinationPath)) {
      throw new Error(ExplorerStrings.fileOrFolderAlreadyExists(sourceItem.name))
    }
    destinationPaths.add(destinationPath)
    operations.push({ isFolder: isDirectory(sourceItem), newUri: destinationPath, oldUri: sourcePath })
  }
  return operations
}

const expandTargetFolder = (items: readonly ExplorerItem[], targetFolder: string): readonly ExplorerItem[] => {
  return items.map((item) => {
    if (item.uri === targetFolder && item.type === DirentType.Directory) {
      return { ...item, type: DirentType.DirectoryExpanded }
    }
    return item
  })
}

export const handleInternalDrop = async (state: ExplorerState, sourcePaths: readonly string[], index: number): Promise<ExplorerState> => {
  const { applicationId, expandedPaths: oldExpandedPaths, isReadonly, items, preserveExpandState, uid } = state
  if (isReadonly) {
    return state
  }
  const targetFolder = getTargetFolder(state, index)
  // Validate before reading the target folder, which can be slow or fail.
  const visibleOperations = getMoveOperations(state, sourcePaths, targetFolder, new Set())
  if (visibleOperations.length === 0) {
    return {
      ...state,
      dropTargets: [],
    }
  }
  const existingPaths = await getExistingPaths(state, targetFolder)
  const operations = getMoveOperations(state, sourcePaths, targetFolder, existingPaths)
  // Extensions can take a while to provide edits, so the drop must be visible before.
  await showMoveStart(
    uid,
    operations.map(({ oldUri }) => oldUri),
  )
  const move = async (): Promise<void> => {
    for (const { newUri, oldUri } of operations) {
      await FileSystem.rename(oldUri, newUri, applicationId)
    }
  }
  try {
    await renameWithEdits(operations, move, applicationId)
  } catch (error) {
    return handleDropError(state, error)
  }
  const expandedItems = expandTargetFolder(items, targetFolder)
  const expandedPaths = preserveExpandState ? [...new Set([...oldExpandedPaths, targetFolder])] : oldExpandedPaths
  // eslint-disable-next-line virtual-dom/no-stale-state-after-await -- explorer commands return the next state derived from their input state; the command wrapper commits it
  const updated = await Refresh.refresh({ ...state, expandedPaths, items: expandedItems })
  return {
    ...updated,
    dropTargets: [],
    movingUris: [],
  }
}
