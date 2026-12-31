import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-drop-provider-error-can-retry'

export const test: Test = async ({ Dialog, expect, Explorer, Extension, FileSystem, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  const control = 'extension-host://faults:///.control'
  await Workspace.setUri(root)
  await using dialog = await Dialog.mockConfirm({ mockReturnValue: true })
  await FileSystem.readFile(`${control}/error-once/rename/workspace/d.txt`)

  // act
  await Explorer.handleDropIndex([], [`${root}/d.txt`], 1)

  // assert
  await dialog.shouldHaveBeenCalledWith('provider failed')
  const rows = Locator('.TreeItem')
  await expect(rows).toHaveCount(5)
  const movingLabel = Locator('.LabelCut')
  await expect(movingLabel).toHaveCount(0)

  // act
  await Explorer.handleDropIndex([], [`${root}/d.txt`], 1)

  // assert
  const names = ['a', 'b', 'b1.txt', 'd.txt', 'c', 'e.txt']
  await expect(rows).toHaveCount(names.length)
  for (const [index, name] of names.entries()) {
    const row = rows.nth(index)
    await expect(row).toHaveAttribute('aria-label', name)
  }
}
