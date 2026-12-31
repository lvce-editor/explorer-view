import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-provider-create-file-listing-error-closes-input'

export const test: Test = async ({ Dialog, expect, Explorer, Extension, FileSystem, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  const control = 'extension-host://faults:///.control'
  await Workspace.setUri(root)
  await using dialog = await Dialog.mockConfirm({ mockReturnValue: true })
  await Explorer.focusNone()
  await Explorer.newFile()
  await Explorer.updateEditingValue('new.txt')
  await FileSystem.readFile(`${control}/error/readDirWithFileTypes/workspace`)

  // act
  await Explorer.acceptEdit()

  // assert
  await dialog.shouldHaveBeenCalledWith('provider failed')
  const input = Locator('.Explorer input')
  const rows = Locator('.TreeItem')
  await expect(input).toHaveCount(0)
  await expect(rows).toHaveCount(5)

  // act
  await FileSystem.readFile(`${control}/reset`)
  await Explorer.refresh()

  // assert
  const created = Locator('.TreeItem[aria-label="new.txt"]')
  await expect(created).toBeVisible()
}
