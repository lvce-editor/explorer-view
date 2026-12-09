import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-context-menu-copy-folder-and-paste'

// Skip reason: This WebKit case depends on the explorer context-menu interaction fixture.
export const skip = ['webkit']

export const test: Test = async ({ ClipBoard, ContextMenu, Explorer, FileSystem, Workspace }) => {
  // arrange
  await ClipBoard.enableMemoryClipBoard()
  const tmpDir = await FileSystem.getTmpDir({ scheme: 'file' })
  await FileSystem.mkdir(`${tmpDir}/source`)
  await FileSystem.writeFile(`${tmpDir}/source/inner.txt`, 'content')
  await FileSystem.mkdir(`${tmpDir}/target`)
  await Workspace.setUri(tmpDir)

  // act
  await Explorer.openContextMenu(0)
  await ContextMenu.selectItem('Copy')
  await Explorer.openContextMenu(1)
  await ContextMenu.selectItem('Paste')

  // assert
  await FileSystem.shouldHaveFile(`${tmpDir}/source/inner.txt`, 'content')
  await FileSystem.shouldHaveFile(`${tmpDir}/target/source/inner.txt`, 'content')
}
