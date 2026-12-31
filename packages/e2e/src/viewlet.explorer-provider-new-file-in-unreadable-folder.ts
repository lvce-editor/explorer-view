import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-provider-new-file-in-unreadable-folder'

export const test: Test = async ({ Dialog, expect, Explorer, Extension, FileSystem, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  const control = 'extension-host://faults:///.control'
  await Workspace.setUri(root)
  await using dialog = await Dialog.mockConfirm({ mockReturnValue: true })
  await FileSystem.readFile(`${control}/error-once/readDirWithFileTypes/workspace/a`)
  await Explorer.focusIndex(0)

  // act
  await Explorer.newFile()

  // assert
  await dialog.shouldHaveBeenCalledWith('provider failed')
  const input = Locator('.Explorer input')
  const rows = Locator('.TreeItem')
  await expect(input).toHaveCount(0)
  await expect(rows).toHaveCount(5)

  // act
  await Explorer.newFile()

  // assert
  await expect(input).toBeVisible()
}
