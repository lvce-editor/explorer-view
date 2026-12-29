import { VError } from '@lvce-editor/verror'
import type { FileOperation } from '../FileOperation/FileOperation.ts'
import type { FileRename } from '../FileRename/FileRename.ts'
import { applyOperation as applyFileOperation } from '../ApplyFileOperation/ApplyFileOperation.ts'
import * as FileOperationType from '../FileOperationType/FileOperationType.ts'
import { renameWithEdits } from '../FileRenameEdits/FileRenameEdits.ts'
import { getErrorCode } from '../GetErrorCode/GetErrorCode.ts'

const getFileRenames = (operations: readonly FileOperation[]): readonly FileRename[] => {
  return operations
    .filter((operation) => operation.type === FileOperationType.Rename)
    .map(({ from, isFolder, path }) => ({ isFolder, newUri: path, oldUri: from }))
}

export const applyFileOperations = async (operations: readonly FileOperation[], applicationId?: string): Promise<string> => {
  try {
    // TODO run operations in parallel if possible
    const run = async (): Promise<void> => {
      for (const operation of operations) {
        await applyFileOperation(operation, applicationId)
      }
    }
    await renameWithEdits(getFileRenames(operations), run, applicationId)
    return ''
  } catch (error) {
    console.error(new VError(error, 'Failed to apply file operations'))
    return `${String(error)} Error code: ${getErrorCode(error) || 'E_EXPLORER_FILE_OPERATION_FAILED'}.`
  }
}
