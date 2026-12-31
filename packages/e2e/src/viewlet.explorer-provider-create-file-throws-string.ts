import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-provider-create-file-throws-string'

export const test: Test = async ({ expect, Explorer, Extension, FileSystem, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  const control = 'extension-host://faults:///.control'
  await Workspace.setUri(root)
  await FileSystem.readFile(`${control}/throw-string-once/writeFile/workspace/new.txt`)
  await Explorer.focusNone()
  await Explorer.newFile()
  await Explorer.updateEditingValue('new.txt')

  // act
  await Explorer.acceptEdit()

  // assert
  const input = Locator('.Explorer input')
  const errorMessage = Locator('.ExplorerErrorMessage')
  await expect(input).toBeVisible()
  await expect(errorMessage).toBeVisible()

  // act
  await Explorer.acceptEdit()

  // assert
  const created = Locator('.TreeItem[aria-label="new.txt"]')
  await expect(created).toBeVisible()
  await expect(errorMessage).toBeHidden()
}
