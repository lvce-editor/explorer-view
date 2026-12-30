import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-context-menu-delete-selected-after-focus-loss'

export const test: Test = async ({ ContextMenu, Dialog, expect, Explorer, FileSystem, Locator, Workspace }) => {
  // arrange
  await Dialog.mockConfirm(() => true)
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.setFiles([
    { content: 'content 1', uri: `${tmpDir}/file1.txt` },
    { content: 'content 2', uri: `${tmpDir}/file2.txt` },
    { content: 'content 3', uri: `${tmpDir}/file3.txt` },
  ])
  await Workspace.setUri(tmpDir)
  await Explorer.selectIndices([0, 1])
  const file1 = Locator('.TreeItem[aria-label="file1.txt"]')
  const file2 = Locator('.TreeItem[aria-label="file2.txt"]')
  const file3 = Locator('.TreeItem[aria-label="file3.txt"]')
  await expect(file1).toHaveClass('TreeItemActive')
  await expect(file2).toHaveClass('TreeItemActive')

  // act
  // Opening the menu on a selected item moves focus out of the list, which blurs the explorer.
  await Explorer.openContextMenu(1)
  await Explorer.handleBlur()
  await ContextMenu.selectItem('Delete')

  // assert
  await expect(file1).toBeHidden()
  await expect(file2).toBeHidden()
  await expect(file3).toBeVisible()
}
