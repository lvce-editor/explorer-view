import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-keyboard-context-menu-multi-selection'

// Skip reason: This WebKit case depends on the explorer context-menu interaction fixture.
export const skip = ['webkit']

export const test: Test = async ({ ContextMenu, Dialog, expect, Explorer, FileSystem, Locator, Workspace }) => {
  // arrange
  await Dialog.mockConfirm(() => true)
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.setFiles([
    { content: '', uri: `${tmpDir}/a.txt` },
    { content: '', uri: `${tmpDir}/b.txt` },
    { content: '', uri: `${tmpDir}/c.txt` },
  ])
  await Workspace.setUri(tmpDir)
  await Explorer.focusIndex(0)
  await Explorer.selectIndices([0, 1])

  // act
  await Explorer.openContextMenu(0)
  await ContextMenu.selectItem('Delete')

  // assert
  const fileA = Locator('.TreeItem[aria-label="a.txt"]')
  const fileB = Locator('.TreeItem[aria-label="b.txt"]')
  const fileC = Locator('.TreeItem[aria-label="c.txt"]')
  await expect(fileA).toBeHidden()
  await expect(fileB).toBeHidden()
  await expect(fileC).toBeVisible()
}
