import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-drop-folder-with-files'

// Skip reason: The explorer interaction in this case still requires WebKit coverage.
export const skip = ['webkit']

export const test: Test = async ({ expect, Explorer, FileSystem, Locator, Workspace }) => {
  // arrange
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.mkdir(`${tmpDir}/new`)
  await Workspace.setUri(tmpDir)
  await Explorer.focusIndex(0)
  await Explorer.handleDragOverIndex(0)
  const opfsRoot = await navigator.storage.getDirectory()
  try {
    const directoryHandle = await opfsRoot.getDirectoryHandle('my first folder', {
      create: true,
    })
    const nestedFileHandle = await directoryHandle.getFileHandle('my first nested file', { create: true })
    const writable = await nestedFileHandle.createWritable({ keepExistingData: false })
    try {
      await writable.write('hello world')
    } finally {
      await writable.close()
    }
    const fileHandles = [directoryHandle]
    const paths: string[] = []
    const index = 0

    // act
    await Explorer.handleDropIndex(fileHandles, paths, index)
    await Explorer.expandRecursively()

    // assert
    const newFolder = Locator('.TreeItem[aria-label="my first folder"]')
    await expect(newFolder).toBeVisible()
    await expect(newFolder).toHaveAttribute('aria-expanded', 'true')
    const newFile = Locator('.TreeItem[aria-label="my first nested file"]')
    await expect(newFile).toBeVisible()
  } finally {
    await opfsRoot.removeEntry('my first folder', { recursive: true })
  }
}
