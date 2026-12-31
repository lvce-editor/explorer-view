import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-provider-hang-delete-keeps-new-focus'

export const test: Test = async ({ Dialog, expect, Explorer, Extension, FileSystem, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  const control = 'extension-host://faults:///.control'
  await Workspace.setUri(root)
  await using _dialog = await Dialog.mockConfirm({ mockReturnValue: true })
  await FileSystem.readFile(`${control}/hang-once/remove/workspace/d.txt`)
  await Explorer.focusIndex(3)
  const deleting = Explorer.removeDirent()

  // act
  await Explorer.handleClick(1)

  // assert
  const file = Locator('.TreeItem[aria-label="d.txt"]')
  await expect(file).toBeVisible()

  // act
  await FileSystem.readFile(`${control}/release/remove/workspace/d.txt`)
  await deleting

  // assert
  const rows = Locator('.TreeItem')
  const b = Locator('.TreeItem[aria-label="b"]')
  await expect(b).toHaveId('TreeItemActive')
  const names = ['a', 'b', 'b1.txt', 'c', 'e.txt']
  await expect(rows).toHaveCount(names.length)
  for (const [index, name] of names.entries()) {
    const row = rows.nth(index)
    await expect(row).toHaveAttribute('aria-label', name)
  }
}
