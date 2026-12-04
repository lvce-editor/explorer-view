import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-create-folder-double-click-empty-space'

export const test: Test = async ({ expect, Explorer, FileSystem, Locator, Workspace }) => {
  // arrange
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.writeFile(`${tmpDir}/file1.txt`, 'content 1')
  await Workspace.setUri(tmpDir)

  // act
  await Explorer.handleClickAt(false, 0, false, false, 20, 100)
  await Explorer.handleDoubleClick(20, 100)

  // assert
  const inputBox = Locator('.Explorer input')
  await expect(inputBox).toBeVisible()
  await expect(inputBox).toBeFocused()

  // act
  await Explorer.updateEditingValue('test-file.txt')
  await Explorer.acceptEdit()

  // assert
  const newFile = Locator('.TreeItem[aria-label="test-file.txt"]')
  await expect(newFile).toBeVisible()
}
