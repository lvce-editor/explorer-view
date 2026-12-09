import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-create-folder-cancel-removes-input'

export const test: Test = async ({ expect, Explorer, FileSystem, Locator, Workspace }) => {
  // arrange
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.writeFile(`${tmpDir}/file1.txt`, 'content 1')
  await Workspace.setUri(tmpDir)

  // act
  await Explorer.newFolder()

  // assert
  const inputBox = Locator('input')
  await expect(inputBox).toBeVisible()
  await expect(inputBox).toBeFocused()

  // act
  await Explorer.updateEditingValue('created-folder')
  await Explorer.cancelEdit()

  // assert
  await expect(inputBox).toBeHidden()
  const treeItems = Locator('.TreeItem')
  await expect(treeItems).toHaveCount(1)
  await FileSystem.shouldHaveFile(`${tmpDir}/file1.txt`, 'content 1')
}
