import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-provider-hang-rename-cancel-hides-late-error'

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

  // act
  await Explorer.cancelEdit()
  await FileSystem.readFile(`${control}/reject/rename/workspace/d.txt`)
  await accepting

  // assert
  const input = Locator('.Explorer input')
  const errorMessage = Locator('.ExplorerErrorMessage')
  const rows = Locator('.TreeItem')
  await expect(input).toHaveCount(0)
  await expect(errorMessage).toBeHidden()
  const names = ['a', 'b', 'c', 'd.txt', 'e.txt']
  await expect(rows).toHaveCount(names.length)
  for (const [index, name] of names.entries()) {
    const row = rows.nth(index)
    await expect(row).toHaveAttribute('aria-label', name)
  }
}
