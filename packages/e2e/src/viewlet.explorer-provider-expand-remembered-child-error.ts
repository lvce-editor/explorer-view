import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-provider-expand-remembered-child-error'

export const test: Test = async ({ Dialog, expect, Explorer, Extension, FileSystem, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  const control = 'extension-host://faults:///.control'
  await Workspace.setUri(root)
  await using dialog = await Dialog.mockConfirm({ mockReturnValue: true })
  await Explorer.focusIndex(0)
  await Explorer.expandRecursively()
  await Explorer.handleClick(0)
  await FileSystem.readFile(`${control}/error/readDirWithFileTypes/workspace/a`)

  // act
  await Explorer.handleClick(0)

  // assert
  await dialog.shouldHaveBeenCalledWith('provider failed')
  const rows = Locator('.TreeItem')
  const folder = Locator('.TreeItem[aria-label="a"]')
  await expect(folder).toHaveAttribute('aria-expanded', 'false')
  await expect(rows).toHaveCount(5)
}
