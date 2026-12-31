import type { RawDirent } from '../RawDirent/RawDirent.ts'

const hasName = (dirent: unknown): dirent is RawDirent => {
  return typeof dirent === 'object' && dirent !== null && 'name' in dirent && typeof dirent.name === 'string' && dirent.name !== ''
}

/**
Extensions can return anything. Entries without a name cannot be displayed or opened, so they are left out.
*/
export const sanitizeDirents = (dirents: unknown): readonly RawDirent[] => {
  if (!Array.isArray(dirents)) {
    throw new TypeError('The file system provider returned an invalid folder listing')
  }
  return dirents.every(hasName) ? dirents : dirents.filter(hasName)
}
