import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-copy-and-paste-multiple-folders'

export const test: Test = async ({ ClipBoard, Explorer, FileSystem, Workspace }) => {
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
  await Explorer.handleCopy()
  await Explorer.focusIndex(2)
  await Explorer.handlePaste()

  // assert
  await FileSystem.shouldHaveFile(`${tmpDir}/a/file-a.txt`, 'content a')
  await FileSystem.shouldHaveFile(`${tmpDir}/b/file-b.txt`, 'content b')
  await FileSystem.shouldHaveFile(`${tmpDir}/dest/a/file-a.txt`, 'content a')
  await FileSystem.shouldHaveFile(`${tmpDir}/dest/b/file-b.txt`, 'content b')
}
