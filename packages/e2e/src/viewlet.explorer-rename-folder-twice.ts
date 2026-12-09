import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-rename-folder-twice'

export const test: Test = async ({ expect, Explorer, FileSystem, Locator, Workspace }) => {
  // arrange
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.mkdir(`${tmpDir}/folder1`)
  await Workspace.setUri(tmpDir)
  await Explorer.focusFirst()

  // act
  await Explorer.renameDirent()
  await Explorer.updateEditingValue('renamed-once')
  await Explorer.acceptEdit()
  await Explorer.renameDirent()
  await Explorer.updateEditingValue('renamed-twice')
  await Explorer.acceptEdit()

  // assert
  const renamed = Locator('.TreeItem[aria-label="renamed-twice"]')
  await expect(renamed).toBeVisible()
  const locator1 = Locator('.TreeItem[aria-label="renamed-once"]')
  await expect(locator1).toBeHidden()
  await FileSystem.shouldHaveFolder(`${tmpDir}/renamed-twice`)
}
