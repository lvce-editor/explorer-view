import { applyFileOperations } from '../ApplyFileOperations/ApplyFileOperations.ts'
import { getFileOperationsElectron } from '../GetFileOperationsElectron/GetFileOperationsElectron.ts'
import * as PathSeparatorType from '../PathSeparatorType/PathSeparatorType.ts'

// TODO copy files in parallel
export const copyFilesElectron = async (
  root: string,
  fileHandles: readonly FileSystemHandle[],
  paths: readonly string[],
  applicationId?: string,
): Promise<void> => {
  const operations = await getFileOperationsElectron(root, paths, fileHandles, PathSeparatorType.Slash)
  const errorMessage = await applyFileOperations(operations, applicationId)
  if (errorMessage) {
    throw new Error(errorMessage)
  }
}
