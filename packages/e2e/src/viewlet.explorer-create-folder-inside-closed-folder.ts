import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-create-folder-inside-closed-folder'

export const test: Test = async ({ expect, Explorer, FileSystem, Locator, Workspace }) => {
  // arrange
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.mkdir(`${tmpDir}/folder1`)
  await FileSystem.writeFile(`${tmpDir}/folder1/existing.txt`, 'content')
  await FileSystem.mkdir(`${tmpDir}/folder2`)
  await FileSystem.mkdir(`${tmpDir}/folder2/nested`)
  await FileSystem.writeFile(`${tmpDir}/folder2/nested/file.txt`, 'content')
  await Workspace.setUri(tmpDir)
  await Explorer.focusIndex(1)

  // act
  await Explorer.newFolder()

  // assert
  const folder2 = Locator('.TreeItem[aria-label="folder2"]')
  await expect(folder2).toHaveAttribute('aria-expanded', 'true')
  const inputBox = Locator('input')
  await expect(inputBox).toBeVisible()
  await expect(inputBox).toBeFocused()

  // act
  await Explorer.updateEditingValue('created-folder')
  await Explorer.acceptEdit()

  // assert
  const newFolder = Locator(`.TreeItem[title="${tmpDir}/folder2/created-folder"]`)
  await expect(newFolder).toBeVisible()
  await FileSystem.shouldHaveFolder(`${tmpDir}/folder2/created-folder`)
}
