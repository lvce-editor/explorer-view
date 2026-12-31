import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-drop-file-with-special-characters'

export const test: Test = async ({ expect, Explorer, FileSystem, Locator, Workspace }) => {
  // arrange
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.mkdir(`${tmpDir}/target [x] +`)
  await FileSystem.writeFile(`${tmpDir}/#1 (ä) &.txt`, 'content')
  await Workspace.setUri(tmpDir)

  // act
  await Explorer.handleDropIndex([], [`${tmpDir}/#1 (ä) &.txt`], 0)

  // assert
  const moved = Locator('.TreeItem[aria-label="#1 (ä) &.txt"]')
  await expect(moved).toHaveAttribute('aria-level', '2')
  await expect(moved).toHaveAttribute('title', `${tmpDir}/target [x] +/#1 (ä) &.txt`)
}
