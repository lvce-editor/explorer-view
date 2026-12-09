import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-select-multiple-folders-individually'

export const test: Test = async ({ expect, Explorer, FileSystem, Locator, Workspace }) => {
  // arrange
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.mkdir(`${tmpDir}/folder1`)
  await FileSystem.mkdir(`${tmpDir}/folder2`)
  await FileSystem.mkdir(`${tmpDir}/folder3`)
  await Workspace.setUri(tmpDir)
  await Explorer.focusIndex(2)

  // act
  await Explorer.toggleIndividualSelection(1)
  await Explorer.toggleIndividualSelection(2)

  // assert
  const locator1 = Locator('.TreeItem').nth(0)
  await expect(locator1).toHaveClass('TreeItem')
  const locator2 = Locator('.TreeItem').nth(1)
  await expect(locator2).toHaveClass('TreeItemActive')
  const locator3 = Locator('.TreeItem').nth(2)
  await expect(locator3).not.toHaveClass('TreeItemActive')
}
