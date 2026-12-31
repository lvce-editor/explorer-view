import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-provider-rename-listing-error-closes-input'

export const test: Test = async ({ Dialog, expect, Explorer, Extension, FileSystem, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  const control = 'extension-host://faults:///.control'
  await Workspace.setUri(root)
  await using dialog = await Dialog.mockConfirm({ mockReturnValue: true })
  await Explorer.focusIndex(3)
  await Explorer.renameDirent()
  await Explorer.updateEditingValue('z.txt')
  await FileSystem.readFile(`${control}/error/readDirWithFileTypes/workspace`)

  // act
  await Explorer.acceptEdit()

  // assert
  await dialog.shouldHaveBeenCalledWith('provider failed')
  const input = Locator('.Explorer input')
  await expect(input).toHaveCount(0)

  // act
  await FileSystem.readFile(`${control}/reset`)
  await Explorer.refresh()

  // assert
  const rows = Locator('.TreeItem')
  const names = ['a', 'b', 'c', 'e.txt', 'z.txt']
  await expect(rows).toHaveCount(names.length)
  for (const [index, name] of names.entries()) {
    const row = rows.nth(index)
    await expect(row).toHaveAttribute('aria-label', name)
  }
}
