import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-context-menu-compare-with-selected'

// Skip reason: This WebKit case depends on the explorer context-menu interaction fixture.
export const skip = ['webkit']

export const test: Test = async ({ ContextMenu, expect, Explorer, FileSystem, Locator, Workspace }) => {
  // arrange
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.setFiles([
    { content: 'left', uri: `${tmpDir}/file1.txt` },
    { content: 'right', uri: `${tmpDir}/file2.txt` },
  ])
  await Workspace.setUri(tmpDir)
  await Explorer.openContextMenu(0)
  await ContextMenu.selectItem('Select for Compare')

  // act
  await Explorer.openContextMenu(1)
  await ContextMenu.selectItem('Compare with Selected')

  // assert
  const diffEditor = Locator('.DiffEditor')
  await expect(diffEditor).toBeVisible()
}
