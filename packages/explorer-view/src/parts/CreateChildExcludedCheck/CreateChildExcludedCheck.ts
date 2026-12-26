import { getCompiledExcluded } from '../GetCompiledExcluded/GetCompiledExcluded.ts'
import { getRelativePath } from '../GetRelativePath/GetRelativePath.ts'
import { isExcluded } from '../IsExcluded/IsExcluded.ts'

// Returns a checker for direct children of parentPath. When the parent is not excluded, its own ancestors are
// already known to be allowed, so a child only needs the candidates that extend the parent's relative path.
// A parent that is excluded, or a child that is not below it, falls back to the full check.
export const createChildExcludedCheck = (root: string, parentPath: string, excluded: readonly string[]): ((childPath: string) => boolean) => {
  if (isExcluded(root, parentPath, excluded)) {
    return (childPath) => isExcluded(root, childPath, excluded)
  }
  const matcher = getCompiledExcluded(excluded)
  const parentRelativePath = getRelativePath(root, parentPath)
  const skipLength = parentRelativePath.length
  return (childPath) => {
    const relativePath = getRelativePath(root, childPath)
    const isBelowParent = parentRelativePath === '' ? relativePath !== '' : relativePath.startsWith(`${parentRelativePath}/`)
    if (!isBelowParent) {
      return isExcluded(root, childPath, excluded)
    }
    const pathParts = relativePath.split('/')
    let candidate = ''
    for (let i = 0; i < pathParts.length; i++) {
      candidate = i === 0 ? pathParts[0] : `${candidate}/${pathParts[i]}`
      if (candidate.length > skipLength && matcher.matches(candidate)) {
        return true
      }
    }
    return false
  }
}
