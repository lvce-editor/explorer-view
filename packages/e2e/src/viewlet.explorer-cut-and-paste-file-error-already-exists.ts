import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-cut-and-paste-file-error-already-exists'

export const test: Test = async ({ ClipBoard, Explorer, FileSystem, Workspace }) => {
  // arrange
  await ClipBoard.enableMemoryClipBoard()
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.mkdir(`${tmpDir}/a`)
  await FileSystem.setFiles([
    { content: 'content', uri: `${tmpDir}/a/file.txt` },
    { content: 'content', uri: `${tmpDir}/file.txt` },
  ])
  await Workspace.setUri(tmpDir)
  await Explorer.focusIndex(0)
  await Explorer.expandRecursively()
  await Explorer.focusIndex(2)

  // act
  await Explorer.handleCut()
  await Explorer.focusIndex(0)
  await Explorer.handlePaste()

  // The rejected move leaves both files in place.
  await FileSystem.shouldHaveFile(`${tmpDir}/file.txt`, 'content')
  await FileSystem.shouldHaveFile(`${tmpDir}/a/file.txt`, 'content')
}
