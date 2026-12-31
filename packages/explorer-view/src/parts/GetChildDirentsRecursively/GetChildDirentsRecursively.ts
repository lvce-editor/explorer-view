import type { ExplorerItem } from '../ExplorerItem/ExplorerItem.ts'
import * as DirentType from '../DirentType/DirentType.ts'
import * as GetChildDirents from '../GetChildDirents/GetChildDirents.ts'
import * as MakeExpanded from '../MakeExpanded/MakeExpanded.ts'

// TODO this is very inefficient
export const getChildDirentsRecursively = async (
  dirent: ExplorerItem,
  pathSeparator: string,
  excluded: readonly string[] = [],
  root: string = dirent.uri,
  applicationId?: string,
  onChildError?: (error: unknown) => void,
): Promise<readonly ExplorerItem[]> => {
  switch (dirent.type) {
    case DirentType.Directory:
    case DirentType.DirectoryExpanded:
    case DirentType.DirectoryExpanding: {
      const childDirents = await GetChildDirents.getChildDirents(pathSeparator, dirent.uri, dirent.depth, excluded, root, applicationId)
      const all = [MakeExpanded.makeExpanded(dirent)]
      for (const childDirent of childDirents) {
        try {
          const childAll = await getChildDirentsRecursively(childDirent, pathSeparator, excluded, root, applicationId, onChildError)
          all.push(...childAll)
        } catch (error) {
          if (!onChildError) {
            throw error
          }
          // Keep the folder collapsed and continue with the others.
          onChildError(error)
          all.push(childDirent)
        }
      }
      return all
    }
    case DirentType.File:
      return [dirent]
    default:
      return []
  }
}
