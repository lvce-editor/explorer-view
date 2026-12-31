import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-provider-delete-error-keeps-file-and-can-retry'

export const test: Test = async ({ Dialog, expect, Explorer, Extension, FileSystem, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  const control = 'extension-host://faults:///.control'
  await Workspace.setUri(root)
  await using dialog = await Dialog.mockConfirm({ mockReturnValue: true })
  await FileSystem.readFile(`${control}/error-once/remove/workspace/d.txt`)
  await Explorer.focusIndex(3)

  // act
  await Explorer.removeDirent()

  // assert
  await dialog.shouldHaveBeenCalledWith('Error: provider failed Error code: E_EXPLORER_FILE_OPERATION_FAILED.')
  const file = Locator('.TreeItem[aria-label="d.txt"]')
  await expect(file).toBeVisible()
  await expect(file).toHaveId('TreeItemActive')

  // act
  await Explorer.removeDirent()

  // assert
  const rows = Locator('.TreeItem')
  const names = ['a', 'b', 'c', 'e.txt']
  await expect(rows).toHaveCount(names.length)
  for (const [index, name] of names.entries()) {
    const row = rows.nth(index)
    await expect(row).toHaveAttribute('aria-label', name)
  }
}
