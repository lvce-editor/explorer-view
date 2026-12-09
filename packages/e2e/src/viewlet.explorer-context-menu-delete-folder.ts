import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-context-menu-delete-folder'

// Skip reason: This WebKit case depends on the explorer context-menu interaction fixture.
export const skip = ['webkit']

export const test: Test = async ({ ContextMenu, Dialog, expect, Explorer, FileSystem, Locator, Workspace }) => {
  // arrange
  await Dialog.mockConfirm(() => true)
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.mkdir(`${tmpDir}/folder1`)
  await FileSystem.mkdir(`${tmpDir}/folder2`)
  await Workspace.setUri(tmpDir)

  // act
  await Explorer.openContextMenu(0)
  await ContextMenu.selectItem('Delete')

  // assert
  const locator1 = Locator('.Explorer .TreeItem[aria-label="folder1"]')
  await expect(locator1).toBeHidden()
  const locator2 = Locator('.Explorer .TreeItem[aria-label="folder2"]')
  await expect(locator2).toBeVisible()
  await FileSystem.shouldHaveFolder(`${tmpDir}/folder2`)
}
