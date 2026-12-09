import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-delete-multiple-folders'

export const test: Test = async ({ Dialog, expect, Explorer, FileSystem, Locator, Workspace }) => {
  // arrange
  await Dialog.mockConfirm(() => true)
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.mkdir(`${tmpDir}/folder-1`)
  await FileSystem.mkdir(`${tmpDir}/folder-2`)
  await FileSystem.mkdir(`${tmpDir}/folder-3`)
  await Workspace.setUri(tmpDir)

  // act
  await Explorer.selectIndices([0, 1])
  await Explorer.removeDirent()

  // assert
  const locator1 = Locator('.Explorer .TreeItem[aria-label="folder-1"]')
  await expect(locator1).toBeHidden()
  const locator2 = Locator('.Explorer .TreeItem[aria-label="folder-2"]')
  await expect(locator2).toBeHidden()
  const locator3 = Locator('.Explorer .TreeItem[aria-label="folder-3"]')
  await expect(locator3).toBeVisible()
  await FileSystem.shouldHaveFolder(`${tmpDir}/folder-3`)
}
