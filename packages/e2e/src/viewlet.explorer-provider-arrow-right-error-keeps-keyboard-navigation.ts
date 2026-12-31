import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-provider-arrow-right-error-keeps-keyboard-navigation'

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
  await Explorer.handleArrowRight()
  await Explorer.handleArrowRight()
  await Explorer.focusNext()

  // assert
  await dialog.shouldHaveBeenCalledWith('provider failed')
  const folder = Locator('.TreeItem[aria-label="a"]')
  const next = Locator('.TreeItem[aria-label="b"]')
  await expect(folder).toHaveAttribute('aria-expanded', 'false')
  await expect(next).toHaveId('TreeItemActive')
}
