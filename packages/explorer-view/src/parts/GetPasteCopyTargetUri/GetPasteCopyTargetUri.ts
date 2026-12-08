import type { ExplorerItem } from '../ExplorerItem/ExplorerItem.ts'
import { getParentFolder } from '../GetParentFolder/GetParentFolder.ts'
import { dirname } from '../Path/Path.ts'

export const getPasteCopyTargetUri = (
  items: readonly ExplorerItem[],
  focusedIndex: number,
  root: string,
  pathSeparator: string,
  files: readonly string[],
): string => {
  const targetUri = getParentFolder(items, focusedIndex, root, pathSeparator)
  if (targetUri !== root && files.includes(targetUri)) {
    // pasting a copied folder onto itself duplicates it next to the original
    return dirname(pathSeparator, targetUri) || root
  }
  return targetUri
}
