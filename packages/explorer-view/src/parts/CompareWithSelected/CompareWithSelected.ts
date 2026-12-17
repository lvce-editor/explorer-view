import type { ExplorerState } from '../ExplorerState/ExplorerState.ts'
import * as GetFocusedFile from '../GetFocusedFile/GetFocusedFile.ts'
import * as OpenDiff from '../OpenDiff/OpenDiff.ts'

export const compareWithSelected = async (state: ExplorerState): Promise<ExplorerState> => {
  const { applicationId, compareSourceUri } = state
  const focusedFile = GetFocusedFile.getFocusedFile(state)
  if (!focusedFile || !compareSourceUri || compareSourceUri === focusedFile.uri) {
    return state
  }
  await OpenDiff.openDiff(compareSourceUri, focusedFile.uri, true, applicationId)
  return {
    // eslint-disable-next-line virtual-dom/no-stale-state-after-await -- explorer commands return the next state derived from their input state; the command wrapper commits it
    ...state,
    compareSourceUri: '',
  }
}
