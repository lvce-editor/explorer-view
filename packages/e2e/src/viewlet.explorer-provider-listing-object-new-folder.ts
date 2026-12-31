import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-provider-listing-object-new-folder'

export const test: Test = async ({ Dialog, expect, Explorer, Extension, FileSystem, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  const control = 'extension-host://faults:///.control'
  await Workspace.setUri(root)
  await using dialog = await Dialog.mockConfirm({ mockReturnValue: true })
  await FileSystem.readFile(`${control}/listing-object/readDirWithFileTypes/workspace/c`)
  await Explorer.focusIndex(2)

  // act
  await Explorer.newFolder()

  // assert
  await dialog.shouldHaveBeenCalledWith('The file system provider returned an invalid folder listing')
  const input = Locator('.Explorer input')
  await expect(input).toHaveCount(0)
  const rows = Locator('.TreeItem')
  await expect(rows).toHaveCount(5)
}
