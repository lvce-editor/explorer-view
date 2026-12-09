import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-context-menu-cut-folder'

// Skip reason: This WebKit case requires the explorer’s clipboard command fixture.
export const skip = ['webkit']

export const test: Test = async ({ ClipBoard, ContextMenu, expect, Explorer, FileSystem, KeyBoard, Locator, Workspace }) => {
  // arrange
  await ClipBoard.enableMemoryClipBoard()
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.mkdir(`${tmpDir}/folder1`)
  await FileSystem.mkdir(`${tmpDir}/folder2`)
  await Workspace.setUri(tmpDir)

  // act
  await Explorer.openContextMenu(0)
  await ContextMenu.selectItem('Cut')

  // assert - folder should have cut decoration
  const treeItemLabel = Locator('.TreeItem[data-index="0"]').locator('.Label')
  await expect(treeItemLabel).toHaveClass('LabelCut')

  // act - cancel the cut operation
  await KeyBoard.press('Escape')

  // assert - folder should no longer have cut decoration
  await expect(treeItemLabel).toHaveJSProperty('className', 'Label')
  await FileSystem.shouldHaveFolder(`${tmpDir}/folder1`)
}
