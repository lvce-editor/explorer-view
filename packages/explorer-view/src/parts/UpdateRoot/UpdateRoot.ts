import type { ExplorerState } from '../ExplorerState/ExplorerState.ts'
import { getTopLevelDirents } from '../GetTopLevelDirents/GetTopLevelDirents.ts'
import { mergeDirents } from '../MergeDirents/MergeDirents.ts'

// TODO add lots of tests for this
export const updateRoot = async (state1: ExplorerState): Promise<ExplorerState> => {
  // @ts-expect-error Legacy state includes a disposed flag.
  if (state1.disposed) {
    return state1
  }
  // const file = nativeFiles.files[0]
  const topLevelDirents = await getTopLevelDirents(state1.root, state1.pathSeparator, [], state1.applicationId)
  // const state2 = Viewlet.getState('Explorer')
  // // TODO what if root changes while reading directories?
  // if (state2.disposed || state2.root !== state1.root) {
  //   return state2
  // }
  const newDirents = mergeDirents(state1.items, topLevelDirents)
  const state3 = {
    // eslint-disable-next-line virtual-dom/no-stale-state-after-await -- explorer commands return the next state derived from their input state; the command wrapper commits it
    ...state1,
    directoryPreload: undefined,
    items: newDirents,
  }
  return state3
}
