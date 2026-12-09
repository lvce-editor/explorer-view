import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-cut-and-paste-multiple-folders'

export const test: Test = async ({ ClipBoard, expect, Explorer, FileSystem, Locator, Workspace }) => {
  // arrange
  await ClipBoard.enableMemoryClipBoard()
  const tmpDir = await FileSystem.getTmpDir({ scheme: 'file' })
  await FileSystem.mkdir(`${tmpDir}/a`)
  await FileSystem.writeFile(`${tmpDir}/a/file-a.txt`, 'content a')
  await FileSystem.mkdir(`${tmpDir}/b`)
  await FileSystem.writeFile(`${tmpDir}/b/file-b.txt`, 'content b')
  await FileSystem.mkdir(`${tmpDir}/dest`)
  await Workspace.setUri(tmpDir)

  // act
  await Explorer.selectIndices([0, 1])
  await Explorer.handleCut()
  await Explorer.focusIndex(2)
  await Explorer.handlePaste()

  // assert
  await FileSystem.shouldHaveFile(`${tmpDir}/dest/a/file-a.txt`, 'content a')
  await FileSystem.shouldHaveFile(`${tmpDir}/dest/b/file-b.txt`, 'content b')
  const entries = await FileSystem.readDir(tmpDir)
  const names = entries.map((entry) => entry.name)
  if (JSON.stringify(names) !== JSON.stringify(['dest'])) {
    throw new Error(`Expected only dest in workspace root after cut, got ${JSON.stringify(names)}`)
  }
  const locator1 = Locator('.TreeItem').nth(0)
  await expect(locator1).toHaveText('dest')
}
