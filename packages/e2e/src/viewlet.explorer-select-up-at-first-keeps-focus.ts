import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-select-up-at-first-keeps-focus'

export const test: Test = async ({ expect, Explorer, FileSystem, Locator, Workspace }) => {
  // arrange
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.setFiles([
    { content: 'content 1', uri: `${tmpDir}/file1.txt` },
    { content: 'content 2', uri: `${tmpDir}/file2.txt` },
    { content: 'content 3', uri: `${tmpDir}/file3.txt` },
  ])
  await Workspace.setUri(tmpDir)
  await Explorer.focusFirst()

  // act
  await Explorer.selectUp()

  // assert
  const file1 = Locator('.TreeItem[aria-label="file1.txt"]')
  await expect(file1).toHaveId('TreeItemActive')
  const locator1 = Locator('.TreeItem')
  await expect(locator1).toHaveCount(3)
}
