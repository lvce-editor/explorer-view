const leadingSlashRegex = /^\//
const trailingSlashRegex = /\/$/

export const getRelativePath = (root: string, path: string): string => {
  const normalizedRoot = root.replaceAll('\\', '/').replace(trailingSlashRegex, '')
  const normalizedPath = path.replaceAll('\\', '/')
  if (normalizedPath === normalizedRoot) {
    return ''
  }
  if (normalizedPath.startsWith(`${normalizedRoot}/`)) {
    return normalizedPath.slice(normalizedRoot.length + 1)
  }
  return normalizedPath.replace(leadingSlashRegex, '')
}
