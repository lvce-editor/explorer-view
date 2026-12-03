import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-delete-folder-with-items'

export const test: Test = async ({ Dialog, expect, Explorer, FileSystem, Locator, Workspace }) => {
  // arrange
  await Dialog.mockConfirm(() => true)
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.mkdir(`${tmpDir}/folder-1`)
  await FileSystem.setFiles([
    { content: '', uri: `${tmpDir}/folder-1/a.txt` },
    { content: '', uri: `${tmpDir}/folder-1/b.txt` },
    { content: '', uri: `${tmpDir}/folder-1/c.txt` },
  ])
  await FileSystem.mkdir(`${tmpDir}/folder-2`)
  await FileSystem.mkdir(`${tmpDir}/folder-3`)
  await Workspace.setUri(tmpDir)
  await Explorer.focusFirst()
  await Explorer.expandAll()

  // act
  await Explorer.removeDirent()

  // assert
  const fileA = Locator('.Explorer .TreeItem[aria-label="a.txt"]')
  const fileB = Locator('.Explorer .TreeItem[aria-label="b.txt"]')
  const fileC = Locator('.Explorer .TreeItem[aria-label="c.txt"]')
  await expect(fileA).toBeHidden()
  await expect(fileB).toBeHidden()
  await expect(fileC).toBeHidden()
}
