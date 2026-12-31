import type { ExplorerItem } from '../ExplorerItem/ExplorerItem.ts'
import type { RawDirent } from '../RawDirent/RawDirent.ts'
import * as DirentType from '../DirentType/DirentType.ts'
import { getParentEndIndex } from '../GetParentEndIndex/GetParentEndIndex.ts'
import { isExpanded } from '../IsExpanded/IsExpanded.ts'
import { normalizeDirentType } from '../NormalizeDirentType/NormalizeDirentType.ts'

const toRawDirent = (item: ExplorerItem): RawDirent => {
  const { name, type } = item
  const normalizedType = normalizeDirentType(type)
  return { name, type: isExpanded({ ...item, type: normalizedType }) ? DirentType.Directory : normalizedType }
}

/**
Returns the entries of a folder that are currently displayed.
*/
export const getKnownDirents = (items: readonly ExplorerItem[], root: string, folder: string): readonly RawDirent[] => {
  const index = items.findIndex((item) => item.uri === folder && item.name !== '')
  if (index === -1 && folder !== root) {
    return []
  }
  const start = index + 1
  const end = index === -1 ? items.length : getParentEndIndex(items, index)
  const depth = index === -1 ? 1 : items[index].depth + 1
  // The input for a new file or folder has no name yet.
  return items
    .slice(start, end)
    .filter((item) => item.depth === depth && item.name !== '')
    .map(toRawDirent)
}
