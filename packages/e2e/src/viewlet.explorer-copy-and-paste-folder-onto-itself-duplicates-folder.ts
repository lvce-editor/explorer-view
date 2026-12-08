import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-copy-and-paste-folder-onto-itself-duplicates-folder'

export const test: Test = async ({ ClipBoard, expect, Explorer, FileSystem, Locator, Workspace }) => {
  // arrange
  await ClipBoard.enableMemoryClipBoard()
  const tmpDir = await FileSystem.getTmpDir({ scheme: 'file' })
  await FileSystem.mkdir(`${tmpDir}/a`)
  await FileSystem.writeFile(`${tmpDir}/a/file.txt`, 'content')
  await Workspace.setUri(tmpDir)
  await Explorer.focusIndex(0)

  // act
  await Explorer.handleCopy()
  await Explorer.handlePaste()

  // assert
  const treeItems = Locator('.TreeItem')
  await expect(treeItems).toHaveCount(2)
  const originalFolder = treeItems.nth(0)
  const duplicatedFolder = treeItems.nth(1)
  await expect(originalFolder).toHaveText('a')
  await expect(duplicatedFolder).toHaveText('a copy')
  await FileSystem.shouldHaveFile(`${tmpDir}/a/file.txt`, 'content')
  await FileSystem.shouldHaveFile(`${tmpDir}/a copy/file.txt`, 'content')
  const entries = await FileSystem.readDir(`${tmpDir}/a`)
  const names = entries.map((entry) => entry.name)
  if (JSON.stringify(names) !== JSON.stringify(['file.txt'])) {
    throw new Error(`Expected original folder to be unchanged, got ${JSON.stringify(names)}`)
  }
}
