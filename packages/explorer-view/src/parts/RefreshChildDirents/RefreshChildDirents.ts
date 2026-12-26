import type { ExplorerItem } from '../ExplorerItem/ExplorerItem.ts'
import { createChildExcludedCheck } from '../CreateChildExcludedCheck/CreateChildExcludedCheck.ts'
import * as DirentType from '../DirentType/DirentType.ts'
import * as FileSystem from '../FileSystem/FileSystem.ts'

const refreshChildDirent = async (
  folder: ExplorerItem,
  dirent: any,
  pathSeparator: string,
  expandedFolders: readonly string[],
  excluded: readonly string[],
  root: string,
  applicationId?: string,
): Promise<readonly ExplorerItem[]> => {
  const path = folder.uri.endsWith(pathSeparator) ? `${folder.uri}${dirent.name}` : `${folder.uri}${pathSeparator}${dirent.name}`
  const isExpandedFolder = expandedFolders.includes(path)
  let type = DirentType.File
  if (dirent.type === 'directory') {
    type = isExpandedFolder ? DirentType.DirectoryExpanded : DirentType.Directory
  }

  const item: ExplorerItem = {
    depth: folder.depth + 1,
    name: dirent.name,
    selected: false,
    type,
    uri: path,
  }

  if (isExpandedFolder && dirent.type === 'directory') {
    const nestedItems = await refreshChildDirents(item, pathSeparator, expandedFolders, excluded, root, applicationId)
    return [item, ...nestedItems]
  }

  return [item]
}

export const refreshChildDirents = async (
  folder: ExplorerItem,
  pathSeparator: string,
  expandedFolders: readonly string[],
  excluded: readonly string[] = [],
  root: string = folder.uri,
  applicationId?: string,
): Promise<readonly ExplorerItem[]> => {
  const rawChildDirents = await FileSystem.readDirectoryCached(folder.uri, applicationId, true)
  const isChildExcluded = createChildExcludedCheck(root, folder.uri, excluded)
  const childDirents = rawChildDirents.filter((dirent) => {
    const path = folder.uri.endsWith(pathSeparator) ? `${folder.uri}${dirent.name}` : `${folder.uri}${pathSeparator}${dirent.name}`
    return !isChildExcluded(path)
  })
  const childItems = await Promise.all(
    childDirents.map(async (dirent) => {
      return refreshChildDirent(folder, dirent, pathSeparator, expandedFolders, excluded, root, applicationId)
    }),
  )
  return childItems.flat()
}
