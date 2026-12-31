import type { ExplorerState } from '../ExplorerState/ExplorerState.ts'
import { acceptCreateFile } from '../AcceptCreateFile/AcceptCreateFile.ts'
import { acceptCreateFolder } from '../AcceptCreateFolder/AcceptCreateFolder.ts'
import { acceptRename } from '../AcceptRename/AcceptRename.ts'
import * as CommandCompletion from '../CommandCompletion/CommandCompletion.ts'
import * as ExplorerEditingType from '../ExplorerEditingType/ExplorerEditingType.ts'
import * as InputSource from '../InputSource/InputSource.ts'

const acceptEditByType = async (state: ExplorerState, editingType: number): Promise<ExplorerState> => {
  switch (editingType) {
    case ExplorerEditingType.CreateFile:
      return acceptCreateFile(state)
    case ExplorerEditingType.CreateFolder:
      return acceptCreateFolder(state)
    case ExplorerEditingType.Rename:
      return acceptRename(state)
    default:
      return state
  }
}

// An edit that is still being saved must not be saved a second time, for example when the input loses focus.
const pendingEdits = new Set<string>()

export const acceptEdit = async (state: ExplorerState, inputSource: number = InputSource.Script): Promise<ExplorerState> => {
  const { editingSessionId, editingType, inputSource: currentInputSource, isReadonly, uid } = state
  const editId = `${uid}/${editingSessionId}`
  if (isReadonly || pendingEdits.has(editId)) {
    return state
  }
  pendingEdits.add(editId)
  let newState: ExplorerState
  try {
    newState = await acceptEditByType(state, editingType)
  } finally {
    pendingEdits.delete(editId)
  }
  if (newState === state) {
    return state
  }
  const completion = CommandCompletion.take(newState)
  const finalState: ExplorerState = {
    ...newState,
    inputSource: currentInputSource === InputSource.User ? inputSource : currentInputSource,
  }
  return completion ? CommandCompletion.set(finalState, completion) : finalState
}
