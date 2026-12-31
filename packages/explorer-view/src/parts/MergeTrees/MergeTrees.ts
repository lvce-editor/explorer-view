import type { Tree } from '../Tree/Tree.ts'
import type { TreeItem } from '../TreeItem/TreeItem.ts'
import * as DirentType from '../DirentType/DirentType.ts'

// Folders that are read again are collapsed, unless they are already displayed as expanded.
const keepExpanded = (oldItems: readonly TreeItem[], newItems: readonly TreeItem[]): readonly TreeItem[] => {
  const expandedNames = new Set(oldItems.filter((item) => item.type === DirentType.DirectoryExpanded).map((item) => item.name))
  return newItems.map((item) => {
    return item.type === DirentType.Directory && expandedNames.has(item.name) ? { ...item, type: DirentType.DirectoryExpanded } : item
  })
}

export const mergeTrees = (a: Tree, b: Tree): Tree => {
  const updates = Object.entries(b).map(([path, items]) => [path, path in a ? keepExpanded(a[path], items) : items])
  return {
    ...a,
    ...Object.fromEntries(updates),
  }
}
