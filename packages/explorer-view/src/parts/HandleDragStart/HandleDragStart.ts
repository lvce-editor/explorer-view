import { RendererWorker } from '@lvce-editor/rpc-registry'
import type { ExplorerState } from '../ExplorerState/ExplorerState.ts'
import { getNativeDrag } from '../GetNativeDrag/GetNativeDrag.ts'
import { VError } from '../VError/VError.ts'

const startNativeDrag = async (paths: readonly string[]): Promise<void> => {
  try {
    await RendererWorker.invoke('ElectronWindow.startDrag', paths)
  } catch (error) {
    console.error(new VError(error, 'Failed to start native drag'))
  }
}

export const handleDragStart = (state: ExplorerState): ExplorerState => {
  const { paths, uris } = getNativeDrag(state)
  if (paths.length === 0) {
    return state
  }
  // The native drag session only settles after the drop, so it must not block
  // the command queue: a drop back onto the explorer needs to run meanwhile.
  void startNativeDrag(paths)
  return {
    ...state,
    isPointerDown: false,
    nativeDragUris: uris,
    pointerDownIndex: -1,
  }
}
