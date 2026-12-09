import { getFileSystemPath, normalizeFileSystemPath } from '../GetFileSystemPath/GetFileSystemPath.ts'

const toPathSet = (paths: readonly string[]): ReadonlySet<string> => {
  return new Set(paths.map(normalizeFileSystemPath))
}

/**
A native drag started from the explorer comes back as ordinary dropped files.
Recognize it by comparing the dropped file paths with the items that the
explorer handed to the native drag, so it can be handled as an internal move.
Returns the explorer uris of the dragged items, or an empty array.
*/
export const getNativeInternalDragPaths = (nativeDragUris: readonly string[], droppedPaths: readonly string[]): readonly string[] => {
  if (nativeDragUris.length === 0 || droppedPaths.length === 0) {
    return []
  }
  const dragged = toPathSet(nativeDragUris.map(getFileSystemPath))
  const dropped = toPathSet(droppedPaths)
  if (dragged.size !== dropped.size) {
    return []
  }
  for (const path of dropped) {
    if (!dragged.has(path)) {
      return []
    }
  }
  return nativeDragUris
}
