import type { ExplorerItem } from '../ExplorerItem/ExplorerItem.ts'
import type { ExplorerState } from '../ExplorerState/ExplorerState.ts'
import * as ApplyFileOperations from '../ApplyFileOperations/ApplyFileOperations.ts'
import { cancelEditRename } from '../CancelEditRename/CancelEditRename.ts'
import { computeExplorerRenamedDirentUpdate } from '../ComputeExplorerRenamedDirentUpdate/ComputeExplorerRenamedDirentUpdate.ts'
import { createTree } from '../CreateTree/CreateTree.ts'
import * as ExplorerEditingType from '../ExplorerEditingType/ExplorerEditingType.ts'
import * as FocusId from '../FocusId/FocusId.ts'
import { getChildDirents } from '../GetChildDirents/GetChildDirents.ts'
import * as GetFileOperationsRename from '../GetFileOperationsRename/GetFileOperationsRename.ts'
import { getIndex } from '../GetIndex/GetIndex.ts'
import { getRenameSiblingFileNames } from '../GetRenameSiblingFileNames/GetRenameSiblingFileNames.ts'
import { handleAcceptedEditError } from '../HandleAcceptedEditError/HandleAcceptedEditError.ts'
import { isFolder } from '../IsFolder/IsFolder.ts'
import { dirname2, join2 } from '../Path/Path.ts'
import { treeToArray } from '../TreeToArray/TreeToArray.ts'
import { updateTree2 } from '../UpdateTree2/UpdateTree2.ts'
import * as ValidateFileName2 from '../ValidateFileName2/ValidateFileName2.ts'

export const acceptRename = async (state: ExplorerState): Promise<ExplorerState> => {
  const { applicationId, editingIndex, editingValue, excluded, items, pathSeparator, root } = state
  const siblingFileNames = getRenameSiblingFileNames(items, editingIndex, pathSeparator)
  const editingErrorMessage = ValidateFileName2.validateFileName2(editingValue, siblingFileNames)
  if (editingErrorMessage) {
    return {
      ...state,
      editingErrorMessage,
    }
  }
  const renamedDirent = items[editingIndex]
  const oldUri = renamedDirent.uri
  const dirname = dirname2(oldUri)
  const newUri = join2(dirname, editingValue)
  if (oldUri === newUri) {
    return cancelEditRename(state, true)
  }
  const operations = GetFileOperationsRename.getFileOperationsRename(renamedDirent.uri, editingValue, isFolder(renamedDirent.type))
  const renameErrorMessage = await ApplyFileOperations.applyFileOperations(operations, applicationId)
  if (renameErrorMessage) {
    return {
      // eslint-disable-next-line virtual-dom/no-stale-state-after-await -- explorer commands return the next state derived from their input state; the command wrapper commits it
      ...state,
      editingErrorMessage: renameErrorMessage,
    }
  }
  let children: readonly ExplorerItem[]
  try {
    children = await getChildDirents(pathSeparator, dirname, renamedDirent.depth - 1, excluded, root, applicationId)
  } catch (error) {
    return handleAcceptedEditError(state, error)
  }
  const tree = createTree(items, root)
  const update = computeExplorerRenamedDirentUpdate(root, dirname, oldUri, children, tree, newUri)
  const newTree = updateTree2(tree, update)
  const newDirents = treeToArray(newTree, root)
  const newFocusedIndex = getIndex(newDirents, newUri)
  return {
    // eslint-disable-next-line virtual-dom/no-stale-state-after-await -- explorer commands return the next state derived from their input state; the command wrapper commits it
    ...state,
    editingErrorMessage: '',
    editingIcon: '',
    editingIndex: -1,
    editingSelectionEnd: 0,
    editingSelectionStart: 0,
    editingType: ExplorerEditingType.None,
    editingValue: '',
    focus: FocusId.List,
    focused: true,
    focusedIndex: newFocusedIndex,
    items: newDirents,
  }
}
