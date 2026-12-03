import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-delete-last-file'

export const test: Test = async ({ Dialog, expect, Explorer, FileSystem, Locator, Workspace }) => {
  // arrange
  await Dialog.mockConfirm(() => true)
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.writeFile(`${tmpDir}/file1.txt`, 'content 1')
  await Workspace.setUri(tmpDir)
  await Explorer.focusFirst()

  // act
  await Explorer.removeDirent()

  // assert
  const file1 = Locator('.Explorer .TreeItem[aria-label="file1.txt"]')
  await expect(file1).toBeHidden()
}
