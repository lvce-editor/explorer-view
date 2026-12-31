import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-provider-expand-throws-string'

export const test: Test = async ({ Dialog, expect, Explorer, Extension, FileSystem, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  const control = 'extension-host://faults:///.control'
  await Workspace.setUri(root)
  await using _dialog = await Dialog.mockConfirm({ mockReturnValue: true })
  await FileSystem.readFile(`${control}/throw-string/readDirWithFileTypes/workspace/a`)

  // act
  await Explorer.handleClick(0)
  await Explorer.handleClick(1)

  // assert
  const a = Locator('.TreeItem[aria-label="a"]')
  const b = Locator('.TreeItem[aria-label="b"]')
  await expect(a).toHaveAttribute('aria-expanded', 'false')
  await expect(b).toHaveAttribute('aria-expanded', 'true')
  await expect(b).toHaveId('TreeItemActive')
}
