import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-context-menu-rename-folder'

// Skip reason: This WebKit case depends on the explorer context-menu interaction fixture.
export const skip = ['webkit']

export const test: Test = async ({ ContextMenu, expect, Explorer, FileSystem, Locator, Workspace }) => {
  // arrange
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.mkdir(`${tmpDir}/folder1`)
  await FileSystem.mkdir(`${tmpDir}/folder2`)
  await Workspace.setUri(tmpDir)

  // act
  await Explorer.openContextMenu(0)
  await ContextMenu.selectItem('Rename')

  // assert
  const inputBox = Locator('input')
  await expect(inputBox).toBeVisible()
  await expect(inputBox).toBeFocused()

  // act
  await Explorer.updateEditingValue('renamed-folder')
  await Explorer.acceptEdit()

  // assert
  const locator1 = Locator('.TreeItem[aria-label="renamed-folder"]')
  await expect(locator1).toBeVisible()
  const locator2 = Locator('.TreeItem[aria-label="folder1"]')
  await expect(locator2).toBeHidden()
  await FileSystem.shouldHaveFolder(`${tmpDir}/renamed-folder`)
}
