import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-copy-paste-mixed-files-and-folders'

// Skip reason: This scenario requires the integrated explorer and workspace filesystem fixtures.
export const skip = 1

export const test: Test = async ({ ClipBoard, expect, Explorer, FileSystem, Locator, Workspace }) => {
  // arrange
  await ClipBoard.enableMemoryClipBoard()
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.mkdir(`${tmpDir}/source/folder`)
  await FileSystem.mkdir(`${tmpDir}/target`)
  await FileSystem.setFiles([
    { content: '', uri: `${tmpDir}/source/file.txt` },
    { content: '', uri: `${tmpDir}/source/folder/nested.txt` },
  ])
  await Workspace.setUri(tmpDir)
  await Explorer.expandRecursively()

  // act
  await Explorer.selectIndices([2, 3])
  await Explorer.handleCopy()
  await Explorer.focusIndex(4)
  await Explorer.handlePaste()
  await Explorer.expandRecursively()

  // assert
  const copiedFile = Locator(`.TreeItem[title="${tmpDir}/target/file.txt"]`)
  const copiedNested = Locator(`.TreeItem[title="${tmpDir}/target/folder/nested.txt"]`)
  await expect(copiedFile).toBeVisible()
  await expect(copiedNested).toBeVisible()
}
