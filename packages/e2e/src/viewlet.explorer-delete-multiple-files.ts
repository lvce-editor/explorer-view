import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-delete-multiple-files'

export const test: Test = async ({ Dialog, expect, Explorer, FileSystem, Locator, Workspace }) => {
  // arrange
  await Dialog.mockConfirm(() => true)
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.setFiles([
    { content: 'content 1', uri: `${tmpDir}/file1.txt` },
    { content: 'content 2', uri: `${tmpDir}/file2.txt` },
    { content: 'content 3', uri: `${tmpDir}/file3.txt` },
  ])

  await Workspace.setUri(tmpDir)

  const file1 = Locator('.Explorer .TreeItem[aria-label="file1.txt"]')
  const file2 = Locator('.Explorer .TreeItem[aria-label="file2.txt"]')
  const file3 = Locator('.Explorer .TreeItem[aria-label="file3.txt"]')

  // act
  await Explorer.focus()

  // assert
  // TODO
  // await expect(explorer).toHaveClass('FocusOutline')
  // await expect(explorer).toBeFocused()

  // act
  await Explorer.focusIndex(2)

  // assert
  // TODO
  // await expect(file3).toHaveClass('FocusOutline')

  // act
  await Explorer.removeDirent()

  // assert
  await expect(file3).toBeHidden()
  // TODO
  // await expect(file2).toHaveClass('FocusOutline')

  // act
  await Explorer.removeDirent()
  // await KeyBoard.press('Delete')

  // assert
  await expect(file2).toBeHidden()
  // TODO
  // await expect(file1).toHaveClass('FocusOutline')

  // act
  await Explorer.removeDirent()

  // assert
  await expect(file1).toBeHidden()
  // TODO
  // await expect(explorer).toHaveClass('FocusOutline')
}
