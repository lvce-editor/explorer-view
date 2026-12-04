import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-drop-folder'

// Skip reason: The explorer interaction in this case still requires WebKit coverage.
export const skip = ['webkit']

export const test: Test = async ({ expect, Explorer, FileSystem, Locator, Workspace }) => {
  // arrange
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.mkdir(`${tmpDir}/new`)
  await Workspace.setUri(tmpDir)
  await Explorer.focusIndex(0)
  await Explorer.handleDragOverIndex(0)

  // act
  const opfsRoot = await navigator.storage.getDirectory()
  try {
    const directoryHandle = await opfsRoot.getDirectoryHandle('my first folder', {
      create: true,
    })
    const fileHandles = [directoryHandle]
    const paths: string[] = []
    const index = 0
    await Explorer.handleDropIndex(fileHandles, paths, index)

    // assert
    const newFolder = Locator('.TreeItem[aria-label="my first folder"]')
    await expect(newFolder).toBeVisible()
    await expect(newFolder).toHaveAttribute('aria-expanded', 'false')
  } finally {
    await opfsRoot.removeEntry('my first folder', { recursive: true })
  }
}
