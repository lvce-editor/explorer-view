import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-provider-refresh-nested-folder-error-updates-other-folders'

export const test: Test = async ({ Dialog, expect, Explorer, Extension, FileSystem, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  const control = 'extension-host://faults:///.control'
  await Workspace.setUri(root)
  await using dialog = await Dialog.mockConfirm({ mockReturnValue: true })
  await Explorer.expandRecursively()
  await FileSystem.readFile(`${control}/error/readDirWithFileTypes/workspace/a/nested`)
  await FileSystem.writeFile(`${root}/b/b2.txt`, 'b2')

  // act
  await Explorer.refresh()

  // assert
  await dialog.shouldHaveBeenCalledWith('provider failed')
  const rows = Locator('.TreeItem')
  const names = ['a', 'nested', 'deep.txt', 'a1.txt', 'a2.txt', 'b', 'b1.txt', 'b2.txt', 'c', 'd.txt', 'e.txt']
  await expect(rows).toHaveCount(names.length)
  for (const [index, name] of names.entries()) {
    const row = rows.nth(index)
    await expect(row).toHaveAttribute('aria-label', name)
  }
}
