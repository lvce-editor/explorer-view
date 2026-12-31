import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-provider-create-file-error-can-retry'

export const test: Test = async ({ expect, Explorer, Extension, FileSystem, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  const control = 'extension-host://faults:///.control'
  await Workspace.setUri(root)
  await FileSystem.readFile(`${control}/error-once/writeFile/workspace/new.txt`)
  await Explorer.focusNone()
  await Explorer.newFile()
  await Explorer.updateEditingValue('new.txt')

  // act
  await Explorer.acceptEdit()

  // assert
  const input = Locator('.Explorer input')
  const errorMessage = Locator('.ExplorerErrorMessage')
  await expect(input).toHaveClass('InputValidationError')
  await expect(errorMessage).toHaveText('Error: provider failed Error code: E_EXPLORER_FILE_OPERATION_FAILED.')

  // act
  await Explorer.acceptEdit()

  // assert
  const created = Locator('.TreeItem[aria-label="new.txt"]')
  const rows = Locator('.TreeItem')
  await expect(created).toBeVisible()
  await expect(input).toHaveCount(0)
  await expect(errorMessage).toBeHidden()
  await expect(rows).toHaveCount(6)
}
