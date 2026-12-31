import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-provider-hang-delete-late-error'

export const test: Test = async ({ Dialog, expect, Explorer, Extension, FileSystem, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  const control = 'extension-host://faults:///.control'
  await Workspace.setUri(root)
  await using dialog = await Dialog.mockConfirm({ mockReturnValue: true })
  await FileSystem.readFile(`${control}/hang-once/remove/workspace/d.txt`)
  await Explorer.focusIndex(3)
  const deleting = Explorer.removeDirent()
  await Explorer.handleClick(1)

  // act
  await FileSystem.readFile(`${control}/reject/remove/workspace/d.txt`)
  await deleting

  // assert
  await dialog.shouldHaveBeenCalledWith('Error: provider failed late Error code: E_EXPLORER_FILE_OPERATION_FAILED.')
  const rows = Locator('.TreeItem')
  const b = Locator('.TreeItem[aria-label="b"]')
  await expect(b).toHaveId('TreeItemActive')
  const names = ['a', 'b', 'b1.txt', 'c', 'd.txt', 'e.txt']
  await expect(rows).toHaveCount(names.length)
  for (const [index, name] of names.entries()) {
    const row = rows.nth(index)
    await expect(row).toHaveAttribute('aria-label', name)
  }
}
