import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-provider-refresh-root-error-then-recovers'

export const test: Test = async ({ Dialog, expect, Explorer, Extension, FileSystem, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  const control = 'extension-host://faults:///.control'
  await Workspace.setUri(root)
  await using dialog = await Dialog.mockConfirm({ mockReturnValue: true })
  await FileSystem.readFile(`${control}/error/readDirWithFileTypes/workspace`)
  await FileSystem.writeFile(`${root}/f.txt`, 'f')
  const created = Locator('.TreeItem[aria-label="f.txt"]')
  await Explorer.refresh()
  await expect(created).toBeHidden()

  // act
  await FileSystem.readFile(`${control}/reset`)
  await Explorer.refresh()

  // assert
  await dialog.shouldHaveBeenCalledWith('provider failed')
  const rows = Locator('.TreeItem')
  await expect(created).toBeVisible()
  await expect(rows).toHaveCount(6)
}
