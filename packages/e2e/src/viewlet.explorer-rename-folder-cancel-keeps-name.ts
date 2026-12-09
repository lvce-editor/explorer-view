import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-rename-folder-cancel-keeps-name'

export const test: Test = async ({ expect, Explorer, FileSystem, Locator, Workspace }) => {
  // arrange
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.mkdir(`${tmpDir}/folder1`)
  await FileSystem.mkdir(`${tmpDir}/folder2`)
  await Workspace.setUri(tmpDir)

  // act
  await Explorer.focusIndex(1)
  await Explorer.renameDirent()

  // assert
  const inputBox = Locator('input')
  await expect(inputBox).toBeVisible()
  await expect(inputBox).toBeFocused()

  // act
  await Explorer.updateEditingValue('renamed-folder')
  await Explorer.cancelEdit()

  // assert
  await expect(inputBox).toBeHidden()
  const folder2 = Locator('.TreeItem[aria-label="folder2"]')
  await expect(folder2).toBeVisible()
  await FileSystem.shouldHaveFolder(`${tmpDir}/folder2`)
}
