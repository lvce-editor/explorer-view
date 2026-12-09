const windowsPath = /^[a-z]:[\\/]/i
const windowsUriPath = /^\/[a-z]:\//i

/**
Returns the local file system path for a local path or `file://` uri,
or an empty string when the uri does not point to the local file system.
*/
export const getFileSystemPath = (uri: string): string => {
  if (uri.startsWith('/') || windowsPath.test(uri)) {
    return uri
  }
  if (!uri.startsWith('file://') || !URL.canParse(uri)) {
    return ''
  }
  const url = new URL(uri)
  if (url.host !== '') {
    return ''
  }
  const path = decodeURIComponent(url.pathname)
  if (windowsUriPath.test(path)) {
    return path.slice(1).replaceAll('/', '\\')
  }
  return path
}

export const normalizeFileSystemPath = (path: string): string => {
  const normalized = path.replaceAll('\\', '/')
  if (normalized.length > 1 && normalized.endsWith('/')) {
    return normalized.slice(0, -1)
  }
  return normalized
}
