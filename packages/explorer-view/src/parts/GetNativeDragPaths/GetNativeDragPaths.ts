import type { ExplorerState } from '../ExplorerState/ExplorerState.ts'
import { getDraggedItems } from '../GetDraggedItems/GetDraggedItems.ts'
import * as PlatformType from '../PlatformType/PlatformType.ts'

const windowsPath = /^[a-z]:[\\/]/i

const isLocalPath = (path: string): boolean => {
  return path.startsWith('/') || windowsPath.test(path)
}

export const isNativeDragEnabled = (state: Pick<ExplorerState, 'platform' | 'root'>): boolean => {
  const { platform, root } = state
  return platform === PlatformType.Electron && isLocalPath(root)
}

export const getNativeDragPaths = (state: ExplorerState): readonly string[] => {
  if (!isNativeDragEnabled(state)) {
    return []
  }
  const paths = getDraggedItems(state).map((item) => item.uri)
  return paths.every(isLocalPath) ? paths : []
}
