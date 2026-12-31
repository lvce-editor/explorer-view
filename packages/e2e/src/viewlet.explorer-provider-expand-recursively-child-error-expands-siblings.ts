import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-provider-expand-recursively-child-error-expands-siblings'

export const test: Test = async ({ Dialog, expect, Explorer, Extension, FileSystem, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  const control = 'extension-host://faults:///.control'
  await Workspace.setUri(root)
  await using dialog = await Dialog.mockConfirm({ mockReturnValue: true })
  await FileSystem.readFile(`${control}/error/readDirWithFileTypes/workspace/a/nested`)
  await Explorer.focusNone()

  // act
  await Explorer.expandRecursively()

  // assert
  await dialog.shouldHaveBeenCalledWith('provider failed')
  const rows = Locator('.TreeItem')
  const nested = Locator('.TreeItem[aria-label="nested"]')
  await expect(nested).toHaveAttribute('aria-expanded', 'false')
  const names = ['a', 'nested', 'a1.txt', 'a2.txt', 'b', 'b1.txt', 'c', 'd.txt', 'e.txt']
  await expect(rows).toHaveCount(names.length)
  for (const [index, name] of names.entries()) {
    const row = rows.nth(index)
    await expect(row).toHaveAttribute('aria-label', name)
  }
}
