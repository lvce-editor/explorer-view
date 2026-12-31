import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-provider-create-folder-error-escape-restores-rows'

export const test: Test = async ({ expect, Explorer, Extension, FileSystem, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  const control = 'extension-host://faults:///.control'
  await Workspace.setUri(root)
  await FileSystem.readFile(`${control}/error/mkdir/workspace/new`)
  await Explorer.focusNone()
  await Explorer.newFolder()
  await Explorer.updateEditingValue('new')
  await Explorer.acceptEdit()
  const errorMessage = Locator('.ExplorerErrorMessage')
  await expect(errorMessage).toBeVisible()

  // act
  await Explorer.cancelEdit()

  // assert
  const input = Locator('.Explorer input')
  const rows = Locator('.TreeItem')
  await expect(errorMessage).toBeHidden()
  await expect(input).toHaveCount(0)
  const names = ['a', 'b', 'c', 'd.txt', 'e.txt']
  await expect(rows).toHaveCount(names.length)
  for (const [index, name] of names.entries()) {
    const row = rows.nth(index)
    await expect(row).toHaveAttribute('aria-label', name)
  }
}
