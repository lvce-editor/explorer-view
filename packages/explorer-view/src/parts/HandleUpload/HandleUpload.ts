import type { ExplorerState } from '../ExplorerState/ExplorerState.ts'
import * as FileSystem from '../FileSystem/FileSystem.ts'
import { refresh } from '../Refresh/Refresh.ts'

export const handleUpload = async (
  state: ExplorerState,
  dirents: readonly { readonly file: Pick<File, 'name' | 'text'>; readonly type: number }[],
): Promise<ExplorerState> => {
  const { applicationId } = state
  const { isReadonly, pathSeparator, root } = state
  if (isReadonly) {
    return state
  }
  // TODO switch
  // TODO symlink might not be possible to be copied
  // TODO create folder if type is 2
  const files = dirents.filter((dirent) => dirent.type === /* File */ 1)
  if (files.length === 0) {
    return state
  }
  for (const dirent of files) {
    // TODO reading text might be inefficient for binary files
    // but not sure how else to send them via jsonrpc
    const content = await dirent.file.text()
    const absolutePath = [root, dirent.file.name].join(pathSeparator)
    await FileSystem.writeFile(absolutePath, content, applicationId)
  }
  return refresh(state)
}
