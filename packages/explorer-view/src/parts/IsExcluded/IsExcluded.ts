import { getCompiledExcluded } from '../GetCompiledExcluded/GetCompiledExcluded.ts'
import { getRelativePath } from '../GetRelativePath/GetRelativePath.ts'

export const isExcluded = (root: string, path: string, excluded: readonly string[]): boolean => {
  const matcher = getCompiledExcluded(excluded)
  const pathParts = getRelativePath(root, path).split('/')
  let candidate = ''
  for (let i = 0; i < pathParts.length; i++) {
    candidate = i === 0 ? pathParts[0] : `${candidate}/${pathParts[i]}`
    if (matcher.matches(candidate)) {
      return true
    }
  }
  return false
}
