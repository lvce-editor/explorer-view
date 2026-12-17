import type { ExplorerState } from '../ExplorerState/ExplorerState.ts'
import * as ApplicationRpc from '../ApplicationRpc/ApplicationRpc.ts'
import { getChildDirents } from '../GetChildDirents/GetChildDirents.ts'
import { isDirectoryHandle } from '../IsDirectoryHandle/IsDirectoryHandle.ts'
import * as LoadContent from '../LoadContent/LoadContent.ts'
import * as Refresh from '../Refresh/Refresh.ts'
import * as UploadFileSystemHandles from '../UploadFileSystemHandles/UploadFileSystemHandles.ts'

const mergeDirents = (oldDirents: readonly any[], newDirents: readonly any[]): readonly any[] => {
  return newDirents
}

const getMergedDirents = async (
  root: string,
  pathSeparator: string,
  dirents: readonly any[],
  excluded: readonly string[],
  applicationId?: string,
): Promise<readonly any[]> => {
  const childDirents = await getChildDirents(pathSeparator, root, 0, excluded, root, applicationId)
  const mergedDirents = mergeDirents(dirents, childDirents)
  return mergedDirents
}

const getDroppedDirectoryWorkspacePath = (fileHandle: FileSystemDirectoryHandle): string => {
  return `html:///${fileHandle.name}`
}

const openDroppedDirectoryAsWorkspace = async (state: ExplorerState, fileHandle: FileSystemDirectoryHandle): Promise<ExplorerState> => {
  const { applicationId } = state
  const path = getDroppedDirectoryWorkspacePath(fileHandle)
  await ApplicationRpc.invoke(applicationId, 'PersistentFileHandle.addHandle', path, fileHandle)
  await ApplicationRpc.invoke(applicationId, 'Workspace.setPath', path)
  const updated = await LoadContent.loadContent(state, undefined)
  return {
    ...updated,
    dropTargets: [],
  }
}

const getFirstDroppedDirectory = (state: ExplorerState, fileHandles: readonly FileSystemHandle[]): FileSystemDirectoryHandle | undefined => {
  const { root } = state
  if (root !== '') {
    return undefined
  }
  for (const fileHandle of fileHandles) {
    if (isDirectoryHandle(fileHandle)) {
      return fileHandle
    }
  }
  return undefined
}

export const handleDrop = async (
  state: ExplorerState,
  fileHandles: readonly FileSystemHandle[],
  _paths: readonly string[],
): Promise<ExplorerState> => {
  const { applicationId, excluded, items, pathSeparator, root } = state
  const droppedDirectory = getFirstDroppedDirectory(state, fileHandles)
  if (droppedDirectory) {
    return openDroppedDirectoryAsWorkspace(state, droppedDirectory)
  }
  if (root === '') {
    return {
      ...state,
      dropTargets: [],
    }
  }
  const handled = await UploadFileSystemHandles.uploadFileSystemHandles(root, pathSeparator, fileHandles, applicationId)
  if (handled) {
    const updated = await Refresh.refresh(state)
    return {
      ...updated,
      dropTargets: [],
    }
  }
  const mergedDirents = await getMergedDirents(root, pathSeparator, items, excluded, applicationId)
  return {
    // eslint-disable-next-line virtual-dom/no-stale-state-after-await -- explorer commands return the next state derived from their input state; the command wrapper commits it
    ...state,
    dropTargets: [],
    items: mergedDirents,
  }
}
