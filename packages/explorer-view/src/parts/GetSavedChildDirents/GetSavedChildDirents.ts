import { createChildExcludedCheck } from '../CreateChildExcludedCheck/CreateChildExcludedCheck.ts'
import * as DirentType from '../DirentType/DirentType.ts'
import * as SortExplorerItems from '../SortExplorerItems/SortExplorerItems.ts'

export const getSavedChildDirents = (
  map: any,
  path: string,
  depth: number,
  excluded: readonly string[],
  pathSeparator: string,
  root: string = path,
): readonly any[] => {
  let children = map[path]
  if (!children) {
    return []
  }
  const dirents = []
  children = SortExplorerItems.sortExplorerItems(children)
  const visible = []
  const displayRoot = path.endsWith(pathSeparator) ? path : path + pathSeparator
  const isChildExcluded = createChildExcludedCheck(root, path, excluded)
  for (const child of children) {
    const childPath = displayRoot + child.name
    if (isChildExcluded(childPath)) {
      continue
    }
    visible.push(child)
  }
  const visibleLength = visible.length
  for (let i = 0; i < visibleLength; i++) {
    const child = visible[i]
    const { name, type } = child
    const childPath = displayRoot + name
    if ((child.type === DirentType.Directory || child.type === DirentType.SymLinkFolder) && childPath in map) {
      dirents.push({
        depth,
        name,
        posInSet: i + 1,
        setSize: visibleLength,
        type: DirentType.DirectoryExpanded,
        uri: childPath,
      })
      const descendants = getSavedChildDirents(map, childPath, depth + 1, excluded, pathSeparator, root)
      for (const descendant of descendants) {
        dirents.push(descendant)
      }
    } else {
      dirents.push({
        depth,
        name,
        posInSet: i + 1,
        setSize: visibleLength,
        type,
        uri: childPath,
      })
    }
  }
  return dirents
}
