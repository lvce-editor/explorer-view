import type { ExplorerState } from '../ExplorerState/ExplorerState.ts'
import * as GetFileIcons from '../GetFileIcons/GetFileIcons.ts'

export const updateIcons = async (state: ExplorerState): Promise<ExplorerState> => {
  const { items, maxLineY, minLineY } = state
  const visible = items.slice(minLineY, maxLineY)
  const { icons, newFileIconCache } = await GetFileIcons.getFileIcons(visible, Object.create(null))
  return {
    // eslint-disable-next-line virtual-dom/no-stale-state-after-await -- explorer commands return the next state derived from their input state; the command wrapper commits it
    ...state,
    fileIconCache: newFileIconCache,
    icons,
  }
}
