import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-create-folder-blur-commits-folder'

export const test: Test = async ({ expect, Explorer, FileSystem, Locator, Workspace }) => {
  // arrange
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.writeFile(`${tmpDir}/file1.txt`, 'content 1')
  await Workspace.setUri(tmpDir)

  // act
  await Explorer.newFolder()

  // assert
  const inputBox = Locator('input')
  await expect(inputBox).toBeFocused()

  // act
  await Explorer.updateEditingValue('created-folder')
  await Explorer.handleInputBlur()

  // assert
  const folder = Locator('.Explorer .TreeItem[aria-label="created-folder"]')
  await expect(folder).toBeVisible()
  await FileSystem.shouldHaveFolder(`${tmpDir}/created-folder`)
}
