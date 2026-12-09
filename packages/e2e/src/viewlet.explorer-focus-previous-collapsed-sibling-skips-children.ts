import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-focus-previous-collapsed-sibling-skips-children'

export const test: Test = async ({ expect, Explorer, FileSystem, Locator, Workspace }) => {
  // arrange
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.mkdir(`${tmpDir}/a`)
  await FileSystem.writeFile(`${tmpDir}/a/child.txt`, 'content')
  await FileSystem.mkdir(`${tmpDir}/b`)
  await Workspace.setUri(tmpDir)
  await Explorer.focusIndex(1)

  // act
  await Explorer.focusPrevious()

  // assert
  const folderA = Locator('.TreeItem[aria-label="a"]')
  await expect(folderA).toHaveId('TreeItemActive')
  const locator1 = Locator('.TreeItem[aria-label="child.txt"]')
  await expect(locator1).toBeHidden()
}
