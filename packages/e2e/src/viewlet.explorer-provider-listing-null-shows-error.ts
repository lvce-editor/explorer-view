import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-provider-listing-null-shows-error'

export const test: Test = async ({ Dialog, expect, Explorer, Extension, FileSystem, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  const control = 'extension-host://faults:///.control'
  await Workspace.setUri(root)
  await using dialog = await Dialog.mockConfirm({ mockReturnValue: true })
  await FileSystem.readFile(`${control}/listing-null-once/readDirWithFileTypes/workspace/a`)

  // act
  await Explorer.handleClick(0)

  // assert
  await dialog.shouldHaveBeenCalledWith('The file system provider returned an invalid folder listing')
  const rows = Locator('.TreeItem')
  const folder = Locator('.TreeItem[aria-label="a"]')
  await expect(folder).toHaveAttribute('aria-expanded', 'false')
  await expect(rows).toHaveCount(5)

  // act
  await Explorer.handleClick(0)

  // assert
  await expect(rows).toHaveCount(8)
}
