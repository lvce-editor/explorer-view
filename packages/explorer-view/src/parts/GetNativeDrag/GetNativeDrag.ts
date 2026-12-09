import type { ExplorerState } from '../ExplorerState/ExplorerState.ts'
import { getDraggedItems } from '../GetDraggedItems/GetDraggedItems.ts'
import { getFileSystemPath } from '../GetFileSystemPath/GetFileSystemPath.ts'
import * as PlatformType from '../PlatformType/PlatformType.ts'

export interface NativeDrag {
  readonly paths: readonly string[]
  readonly uris: readonly string[]
}

const emptyNativeDrag: NativeDrag = {
  paths: [],
  uris: [],
}

export const isNativeDragEnabled = (state: Pick<ExplorerState, 'platform' | 'root'>): boolean => {
  const { platform, root } = state
  return platform === PlatformType.Electron && getFileSystemPath(root) !== ''
}

export const getNativeDrag = (state: ExplorerState): NativeDrag => {
  if (!isNativeDragEnabled(state)) {
    return emptyNativeDrag
  }
  const uris = getDraggedItems(state).map((item) => item.uri)
  const paths = uris.map(getFileSystemPath)
  if (paths.length === 0 || paths.includes('')) {
    return emptyNativeDrag
  }
  return { paths, uris }
}
