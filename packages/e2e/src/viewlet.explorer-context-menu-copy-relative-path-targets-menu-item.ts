import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-context-menu-copy-relative-path-targets-menu-item'

// Skip reason: This WebKit case requires the explorer’s clipboard command fixture.
export const skip = ['webkit']

export const test: Test = async ({ ClipBoard, ContextMenu, Explorer, FileSystem, Workspace }) => {
  // arrange
  await ClipBoard.enableMemoryClipBoard()
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.setFiles([
    { content: 'content 1', uri: `${tmpDir}/file1.txt` },
    { content: 'content 2', uri: `${tmpDir}/file2.txt` },
    { content: 'content 3', uri: `${tmpDir}/file3.txt` },
  ])
  await Workspace.setUri(tmpDir)
  await Explorer.focusIndex(2)

  // act
  await Explorer.openContextMenu(0)
  await ContextMenu.selectItem('Copy Relative Path')

  // assert
  await ClipBoard.shouldHaveText('file1.txt')
}
