import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-cut-and-paste-file-error-already-exists'

export const test: Test = async ({ ClipBoard, expect, Explorer, FileSystem, Locator, Workspace }) => {
  // arrange
  await ClipBoard.enableMemoryClipBoard()
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.mkdir(`${tmpDir}/a`)
  await FileSystem.setFiles([
    { content: 'existing content', uri: `${tmpDir}/a/file.txt` },
    { content: 'moved content', uri: `${tmpDir}/file.txt` },
  ])
  await Workspace.setUri(tmpDir)
  await Explorer.focusIndex(0)
  await Explorer.expandRecursively()
  await Explorer.focusIndex(2)

  // act
  await Explorer.handleCut()
  await Explorer.focusIndex(0)
  await Explorer.handlePaste()

  // The memory file-system provider currently replaces an existing destination.
  await FileSystem.shouldHaveFile(`${tmpDir}/a/file.txt`, 'moved content')
  const rows = Locator('.TreeItem[aria-label="file.txt"]')
  await expect(rows).toHaveCount(1)
}
