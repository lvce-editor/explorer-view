import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-open-containing-folder-after-rename'

// Skip reason: This WebKit case depends on the explorer context-menu interaction fixture.
export const skip = ['webkit']

export const test: Test = async ({ ContextMenu, expect, Explorer, FileSystem, Locator, Workspace }) => {
  // arrange
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.mkdir(`${tmpDir}/folder/nested`)
  await FileSystem.setFiles([
    { content: '', uri: `${tmpDir}/folder/nested/file.txt` },
    { content: '', uri: `${tmpDir}/root.txt` },
  ])
  await Workspace.setUri(tmpDir)
  await Explorer.expandRecursively()
  await Explorer.focusIndex(2)
  await Explorer.renameDirent()
  await Explorer.updateEditingValue('renamed.txt')
  await Explorer.acceptEdit()

  // act
  await Explorer.openContextMenu(2)
  await ContextMenu.selectItem('Open Containing Folder')

  // assert
  const containingFolder = Locator('.TreeItem[aria-label="nested"]')
  const renamed = Locator('.TreeItem[aria-label="renamed.txt"]')
  await expect(containingFolder).toBeVisible()
  await expect(containingFolder).toHaveAttribute('aria-expanded', 'true')
  await expect(renamed).toBeVisible()
}
