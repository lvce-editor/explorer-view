import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-provider-hang-late-error-shows-message'

export const test: Test = async ({ Dialog, expect, Explorer, Extension, FileSystem, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  const control = 'extension-host://faults:///.control'
  await Workspace.setUri(root)
  await using dialog = await Dialog.mockConfirm({ mockReturnValue: true })
  await FileSystem.readFile(`${control}/hang-once/readDirWithFileTypes/workspace/a`)
  const expanding = Explorer.handleClick(0)
  await Explorer.handleClick(1)

  // act
  await FileSystem.readFile(`${control}/reject/readDirWithFileTypes/workspace/a`)
  await expanding

  // assert
  await dialog.shouldHaveBeenCalledWith('provider failed late')
  const rows = Locator('.TreeItem')
  const a = Locator('.TreeItem[aria-label="a"]')
  const b = Locator('.TreeItem[aria-label="b"]')
  await expect(a).toHaveAttribute('aria-expanded', 'false')
  await expect(b).toHaveId('TreeItemActive')
  const names = ['a', 'b', 'b1.txt', 'c', 'd.txt', 'e.txt']
  await expect(rows).toHaveCount(names.length)
  for (const [index, name] of names.entries()) {
    const row = rows.nth(index)
    await expect(row).toHaveAttribute('aria-label', name)
  }
}
