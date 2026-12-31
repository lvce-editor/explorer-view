import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-provider-expand-all-error-expands-other-folders'

export const test: Test = async ({ Dialog, expect, Explorer, Extension, FileSystem, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  const control = 'extension-host://faults:///.control'
  await Workspace.setUri(root)
  await using dialog = await Dialog.mockConfirm({ mockReturnValue: true })
  await FileSystem.readFile(`${control}/error/readDirWithFileTypes/workspace/a`)
  await Explorer.focusIndex(0)

  // act
  await Explorer.expandAll()

  // assert
  await dialog.shouldHaveBeenCalledWith('provider failed')
  const rows = Locator('.TreeItem')
  const a = Locator('.TreeItem[aria-label="a"]')
  const b = Locator('.TreeItem[aria-label="b"]')
  const c = Locator('.TreeItem[aria-label="c"]')
  await expect(a).toHaveAttribute('aria-expanded', 'false')
  await expect(b).toHaveAttribute('aria-expanded', 'true')
  await expect(c).toHaveAttribute('aria-expanded', 'true')
  const names = ['a', 'b', 'b1.txt', 'c', 'd.txt', 'e.txt']
  await expect(rows).toHaveCount(names.length)
  for (const [index, name] of names.entries()) {
    const row = rows.nth(index)
    await expect(row).toHaveAttribute('aria-label', name)
  }
}
