import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-provider-rename-error-can-retry'

export const test: Test = async ({ expect, Explorer, Extension, FileSystem, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  const control = 'extension-host://faults:///.control'
  await Workspace.setUri(root)
  await FileSystem.readFile(`${control}/error-once/rename/workspace/d.txt`)
  await Explorer.focusIndex(3)
  await Explorer.renameDirent()
  await Explorer.updateEditingValue('z.txt')

  // act
  await Explorer.acceptEdit()

  // assert
  const input = Locator('.Explorer input')
  const errorMessage = Locator('.ExplorerErrorMessage')
  await expect(errorMessage).toHaveText('Error: provider failed Error code: E_EXPLORER_FILE_OPERATION_FAILED.')
  await expect(input).toBeVisible()

  // act
  await Explorer.acceptEdit()

  // assert
  const renamed = Locator('.TreeItem[aria-label="z.txt"]')
  const rows = Locator('.TreeItem')
  await expect(renamed).toHaveId('TreeItemActive')
  await expect(errorMessage).toBeHidden()
  const names = ['a', 'b', 'c', 'e.txt', 'z.txt']
  await expect(rows).toHaveCount(names.length)
  for (const [index, name] of names.entries()) {
    const row = rows.nth(index)
    await expect(row).toHaveAttribute('aria-label', name)
  }
}
