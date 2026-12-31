import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-provider-create-file-in-collapsed-folder-error'

export const test: Test = async ({ expect, Explorer, Extension, FileSystem, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  const control = 'extension-host://faults:///.control'
  await Workspace.setUri(root)
  await FileSystem.readFile(`${control}/error/writeFile/workspace/b/new.txt`)
  await Explorer.focusIndex(1)
  await Explorer.newFile()
  await Explorer.updateEditingValue('new.txt')

  // act
  await Explorer.acceptEdit()

  // assert
  const input = Locator('.Explorer input')
  const errorMessage = Locator('.ExplorerErrorMessage')
  const sibling = Locator('.TreeItem[aria-label="b1.txt"]')
  await expect(input).toBeVisible()
  await expect(errorMessage).toBeVisible()
  await expect(sibling).toBeVisible()

  // act
  await Explorer.cancelEdit()

  // assert
  const rows = Locator('.TreeItem')
  const names = ['a', 'b', 'b1.txt', 'c', 'd.txt', 'e.txt']
  await expect(rows).toHaveCount(names.length)
  for (const [index, name] of names.entries()) {
    const row = rows.nth(index)
    await expect(row).toHaveAttribute('aria-label', name)
  }
}
