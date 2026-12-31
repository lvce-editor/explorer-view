import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-provider-hang-refresh-late-error-keeps-expanded-folder'

export const test: Test = async ({ Dialog, expect, Explorer, Extension, FileSystem, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  const control = 'extension-host://faults:///.control'
  await Workspace.setUri(root)
  await using dialog = await Dialog.mockConfirm({ mockReturnValue: true })
  await FileSystem.readFile(`${control}/hang-once/readDirWithFileTypes/workspace`)
  const refreshing = Explorer.refresh()
  await Explorer.handleClick(1)

  // act
  await FileSystem.readFile(`${control}/reject/readDirWithFileTypes/workspace`)
  await refreshing

  // assert
  await dialog.shouldHaveBeenCalledWith('provider failed late')
  const rows = Locator('.TreeItem')
  const b = Locator('.TreeItem[aria-label="b"]')
  await expect(b).toHaveAttribute('aria-expanded', 'true')
  await expect(b).toHaveId('TreeItemActive')
  await expect(rows).toHaveCount(6)
}
