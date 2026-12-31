import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-provider-hang-rename-cancel-shows-late-rename'

export const test: Test = async ({ expect, Explorer, Extension, FileSystem, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  const control = 'extension-host://faults:///.control'
  await Workspace.setUri(root)
  await FileSystem.readFile(`${control}/hang-once/rename/workspace/d.txt`)
  await Explorer.focusIndex(3)
  await Explorer.renameDirent()
  await Explorer.updateEditingValue('z.txt')
  const accepting = Explorer.acceptEdit()
  await Explorer.cancelEdit()
  await Explorer.handleClick(1)

  // act
  await FileSystem.readFile(`${control}/release/rename/workspace/d.txt`)
  await accepting

  // assert
  const rows = Locator('.TreeItem')
  const b = Locator('.TreeItem[aria-label="b"]')
  await expect(b).toHaveId('TreeItemActive')
  const names = ['a', 'b', 'b1.txt', 'c', 'e.txt', 'z.txt']
  await expect(rows).toHaveCount(names.length)
  for (const [index, name] of names.entries()) {
    const row = rows.nth(index)
    await expect(row).toHaveAttribute('aria-label', name)
  }
}
