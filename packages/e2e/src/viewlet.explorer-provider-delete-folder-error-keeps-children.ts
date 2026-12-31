import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-provider-delete-folder-error-keeps-children'

export const test: Test = async ({ Dialog, expect, Explorer, Extension, FileSystem, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  const control = 'extension-host://faults:///.control'
  await Workspace.setUri(root)
  await using dialog = await Dialog.mockConfirm({ mockReturnValue: true })
  await FileSystem.readFile(`${control}/error/remove/workspace/a`)
  await Explorer.handleClick(0)

  // act
  await Explorer.removeDirent()

  // assert
  await dialog.shouldHaveBeenCalledWith('Error: provider failed Error code: E_EXPLORER_FILE_OPERATION_FAILED.')
  const rows = Locator('.TreeItem')
  const names = ['a', 'nested', 'a1.txt', 'a2.txt', 'b', 'c', 'd.txt', 'e.txt']
  await expect(rows).toHaveCount(names.length)
  for (const [index, name] of names.entries()) {
    const row = rows.nth(index)
    await expect(row).toHaveAttribute('aria-label', name)
  }
}
