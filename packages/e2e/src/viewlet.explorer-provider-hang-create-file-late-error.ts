import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-provider-hang-create-file-late-error'

export const test: Test = async ({ expect, Explorer, Extension, FileSystem, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  const control = 'extension-host://faults:///.control'
  await Workspace.setUri(root)
  await FileSystem.readFile(`${control}/hang-once/writeFile/workspace/new.txt`)
  await Explorer.focusNone()
  await Explorer.newFile()
  await Explorer.updateEditingValue('new.txt')
  const accepting = Explorer.acceptEdit()
  await Explorer.updateEditingValue('other.txt')

  // act
  await FileSystem.readFile(`${control}/reject/writeFile/workspace/new.txt`)
  await accepting

  // assert
  const input = Locator('.Explorer input')
  const errorMessage = Locator('.ExplorerErrorMessage')
  await expect(errorMessage).toHaveText('Error: provider failed late Error code: E_EXPLORER_FILE_OPERATION_FAILED.')
  await expect(input).toBeVisible()

  // act
  await Explorer.acceptEdit()

  // assert
  const created = Locator('.TreeItem[aria-label="other.txt"]')
  await expect(created).toBeVisible()
}
