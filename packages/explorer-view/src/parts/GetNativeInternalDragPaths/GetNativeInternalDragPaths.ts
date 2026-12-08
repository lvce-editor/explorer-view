/**
A native drag started from the explorer comes back as ordinary dropped files.
Recognize it by comparing the dropped file paths with the paths that the
explorer handed to the native drag, so it can be handled as an internal move.
*/
export const getNativeInternalDragPaths = (nativeDragPaths: readonly string[], droppedPaths: readonly string[]): readonly string[] => {
  if (nativeDragPaths.length === 0 || droppedPaths.length === 0) {
    return []
  }
  const dragged = new Set(nativeDragPaths)
  const dropped = new Set(droppedPaths)
  if (dragged.size !== dropped.size) {
    return []
  }
  for (const path of dropped) {
    if (!dragged.has(path)) {
      return []
    }
  }
  return nativeDragPaths
}
