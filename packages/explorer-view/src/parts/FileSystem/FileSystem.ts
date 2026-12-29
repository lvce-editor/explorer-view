import * as ApplicationRpc from '../ApplicationRpc/ApplicationRpc.ts'
import * as DirectoryCache from '../DirectoryCache/DirectoryCache.ts'

export const remove = async (dirent: string, applicationId?: string): Promise<void> => {
  await ApplicationRpc.invoke(applicationId, 'FileSystem.remove', dirent)
  await DirectoryCache.invalidateParent(dirent, applicationId)
}

export const readDirWithFileTypes = async (uri: string, applicationId?: string): Promise<readonly any[]> => {
  return ApplicationRpc.invoke(applicationId, 'FileSystem.readDirWithFileTypes', uri)
}

export const readFile = async (uri: string, applicationId?: string): Promise<string> => {
  return ApplicationRpc.invoke(applicationId, 'FileSystem.readFile', uri)
}

export const isReadonly = async (root: string, applicationId?: string): Promise<boolean> => {
  return ApplicationRpc.invoke(applicationId, 'FileSystem.isReadonly', root)
}

export const getRealPath = async (path: string, applicationId?: string): Promise<string> => {
  return ApplicationRpc.invoke(applicationId, 'FileSystem.getRealPath', path)
}

export const stat = async (dirent: string, applicationId?: string): Promise<any> => {
  return ApplicationRpc.invoke(applicationId, 'FileSystem.stat', dirent)
}

export const writeFile = async (uri: string, content: string, applicationId?: string): Promise<void> => {
  await ApplicationRpc.invoke(applicationId, 'FileSystem.writeFile', uri, content)
  await DirectoryCache.invalidateParent(uri, applicationId)
}

/**
Changes the content of an existing file. Without a refresh, workspace views are not updated.
*/
export const updateFile = async (uri: string, content: string, refresh: boolean, applicationId?: string): Promise<void> => {
  await ApplicationRpc.invoke(applicationId, 'FileSystem.writeFile', uri, content, 'utf8', refresh)
}

export const writeBlob = async (uri: string, blob: Blob, applicationId?: string): Promise<void> => {
  await ApplicationRpc.invoke(applicationId, 'FileSystem.writeBlob', uri, blob)
  await DirectoryCache.invalidateParent(uri, applicationId)
}

export const mkdir = async (uri: string, applicationId?: string): Promise<void> => {
  await ApplicationRpc.invoke(applicationId, 'FileSystem.mkdir', uri)
  await DirectoryCache.invalidateParent(uri, applicationId)
}

export const rename = async (oldUri: string, newUri: string, applicationId?: string): Promise<void> => {
  await ApplicationRpc.invoke(applicationId, 'FileSystem.rename', oldUri, newUri)
  await DirectoryCache.invalidateParent(oldUri, applicationId)
  await DirectoryCache.invalidateParent(newUri, applicationId)
}

export const copy = async (oldUri: string, newUri: string, applicationId?: string): Promise<void> => {
  await ApplicationRpc.invoke(applicationId, 'FileSystem.copy', oldUri, newUri)
  await DirectoryCache.invalidateParent(newUri, applicationId)
}

export const readDirectoryCached = DirectoryCache.readDirectory
