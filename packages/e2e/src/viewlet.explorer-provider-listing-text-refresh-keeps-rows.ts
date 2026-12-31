import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-provider-listing-text-refresh-keeps-rows'

export const test: Test = async ({ Dialog, expect, Explorer, Extension, FileSystem, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  const control = 'extension-host://faults:///.control'
  await Workspace.setUri(root)
  await using dialog = await Dialog.mockConfirm({ mockReturnValue: true })
  await FileSystem.readFile(`${control}/listing-text/readDirWithFileTypes/workspace`)

  // act
  await Explorer.refresh()

  // assert
  await dialog.shouldHaveBeenCalledWith('The file system provider returned an invalid folder listing')
  const rows = Locator('.TreeItem')
  const names = ['a', 'b', 'c', 'd.txt', 'e.txt']
  await expect(rows).toHaveCount(names.length)
  for (const [index, name] of names.entries()) {
    const row = rows.nth(index)
    await expect(row).toHaveAttribute('aria-label', name)
  }
}
