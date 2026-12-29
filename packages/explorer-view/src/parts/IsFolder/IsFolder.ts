import * as DirentType from '../DirentType/DirentType.ts'

const folderTypes: readonly number[] = [DirentType.Directory, DirentType.DirectoryExpanded, DirentType.DirectoryExpanding]

export const isFolder = (type: number): boolean => {
  return folderTypes.includes(type)
}
