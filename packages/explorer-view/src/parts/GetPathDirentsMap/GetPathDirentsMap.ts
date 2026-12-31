import type { RawDirent } from '../RawDirent/RawDirent.ts'
import * as FileSystem from '../FileSystem/FileSystem.ts'

interface PathDirentsOptions {
  readonly applicationId?: string | undefined
  // Receives the errors of the paths that cannot be read.
  readonly errors?: Record<string, unknown>
  readonly refresh?: boolean
}

export const getPathDirentsMap = async (
  allPaths: readonly string[],
  { applicationId, errors = Object.create(null), refresh = false }: PathDirentsOptions = {},
): Promise<Record<string, readonly RawDirent[]>> => {
  const pathToDirents: Record<string, readonly RawDirent[]> = Object.create(null)
  await Promise.all(
    allPaths.map(async (path) => {
      try {
        const dirents = await FileSystem.readDirectoryCached(path, applicationId, refresh)
        pathToDirents[path] = dirents
      } catch (error) {
        errors[path] = error
      }
    }),
  )
  return pathToDirents
}
