import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-create-file-error-permission-denied-escape-then-create-again'

// Skip reason: This scenario requires the integrated explorer and workspace filesystem fixtures.
export const skip = 1

export const test: Test = async ({ expect, Explorer, Extension, FileSystem, Locator, Workspace }) => {
  // arrange
  const uri = import.meta.resolve('../fixtures/sample.file-system-provider-create-file-error-permission-denied')
  await using _extension = await Extension.addWebExtension(uri)
  const prefix = 'extension-host://xyz://'
  await FileSystem.setFiles([
    { content: 'content 1', uri: `${prefix}/file1.txt` },
    { content: 'content 2', uri: `${prefix}/file2.txt` },
    { content: 'content 3', uri: `${prefix}/file3.txt` },
  ])
  await Workspace.setUri(`${prefix}/`)

  const inputBox = Locator('input')
  const errorMessage = Locator('.ExplorerErrorMessage')
  const items = Locator('.TreeItem')

  // act
  await Explorer.newFile()
  await Explorer.updateEditingValue('file4.txt')
  await Explorer.acceptEdit()

  // assert
  await expect(inputBox).toHaveClass('InputValidationError')
  await expect(errorMessage).toBeVisible()
  await expect(errorMessage).toHaveText('Error: Failed to execute file system provider: Permission Denied')

  // act
  await Explorer.cancelEdit()

  // assert
  await expect(inputBox).toBeHidden()
  await expect(items).toHaveCount(3)

  // act
  await Explorer.newFile()

  // assert
  await expect(inputBox).toBeVisible()
  await expect(inputBox).toBeFocused()
  await expect(inputBox).toHaveValue('')
  await expect(errorMessage).toBeHidden()
  await expect(items).toHaveCount(4)
}
