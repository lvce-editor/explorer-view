import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-provider-rename-folder-error-keeps-children'

export const test: Test = async ({ expect, Explorer, Extension, FileSystem, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  const control = 'extension-host://faults:///.control'
  await Workspace.setUri(root)
  await FileSystem.readFile(`${control}/error/rename/workspace/a`)
  await Explorer.handleClick(0)
  await Explorer.renameDirent()
  await Explorer.updateEditingValue('x')
  await Explorer.acceptEdit()

  // act
  await Explorer.cancelEdit()

  // assert
  const rows = Locator('.TreeItem')
  const folder = Locator('.TreeItem[aria-label="a"]')
  await expect(folder).toHaveAttribute('aria-expanded', 'true')
  await expect(folder).toHaveId('TreeItemActive')
  const names = ['a', 'nested', 'a1.txt', 'a2.txt', 'b', 'c', 'd.txt', 'e.txt']
  await expect(rows).toHaveCount(names.length)
  for (const [index, name] of names.entries()) {
    const row = rows.nth(index)
    await expect(row).toHaveAttribute('aria-label', name)
  }
}
