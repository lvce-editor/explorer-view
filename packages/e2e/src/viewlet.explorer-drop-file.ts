import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-drop-file'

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
    const fileHandle = await opfsRoot.getFileHandle('my first file', {
      create: true,
    })
    const fileHandles = [fileHandle]
    const paths: string[] = []
    const index = 0

    // act
    await Explorer.handleDropIndex(fileHandles, paths, index)

    // assert
    const newFile = Locator('.TreeItem[aria-label="my first file"]')
    await expect(newFile).toBeVisible()
  } finally {
    await opfsRoot.removeEntry('my first file')
  }
}
