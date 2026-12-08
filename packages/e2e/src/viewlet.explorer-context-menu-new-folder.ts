import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-context-menu-new-folder'

// Skip reason: This WebKit case depends on the explorer context-menu interaction fixture.
export const skip = ['webkit']

export const test: Test = async ({ ContextMenu, expect, Explorer, FileSystem, Locator, Workspace }) => {
  // arrange
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.writeFile(`${tmpDir}/file1.txt`, 'content 1')
  await Workspace.setUri(tmpDir)

  // act
  await Explorer.openContextMenu(-1)
  await ContextMenu.selectItem('New Folder...')

  // assert
  const inputBox = Locator('input')
  await expect(inputBox).toBeVisible()
  await expect(inputBox).toBeFocused()
}
