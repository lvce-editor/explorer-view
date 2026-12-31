import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-provider-expand-nested-error-keeps-parent-expanded'

export const test: Test = async ({ Dialog, expect, Explorer, Extension, FileSystem, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  const control = 'extension-host://faults:///.control'
  await Workspace.setUri(root)
  await using dialog = await Dialog.mockConfirm({ mockReturnValue: true })
  await FileSystem.readFile(`${control}/error/readDirWithFileTypes/workspace/a/nested`)
  await Explorer.handleClick(0)

  // act
  await Explorer.handleClick(1)

  // assert
  await dialog.shouldHaveBeenCalledWith('provider failed')
  const rows = Locator('.TreeItem')
  const parent = Locator('.TreeItem[aria-label="a"]')
  const nested = Locator('.TreeItem[aria-label="nested"]')
  await expect(parent).toHaveAttribute('aria-expanded', 'true')
  await expect(nested).toHaveAttribute('aria-expanded', 'false')
  await expect(rows).toHaveCount(8)
}
