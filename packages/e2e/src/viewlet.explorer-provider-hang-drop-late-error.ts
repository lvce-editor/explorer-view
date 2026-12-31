import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-provider-hang-drop-late-error'

export const test: Test = async ({ Dialog, expect, Explorer, Extension, FileSystem, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  const control = 'extension-host://faults:///.control'
  await Workspace.setUri(root)
  await using dialog = await Dialog.mockConfirm({ mockReturnValue: true })
  await FileSystem.readFile(`${control}/hang-once/rename/workspace/d.txt`)
  const dropping = Explorer.handleDropIndex([], [`${root}/d.txt`], 2)
  await Explorer.handleClick(1)
  const movingLabel = Locator('.TreeItem[aria-label="d.txt"] .LabelCut')
  await expect(movingLabel).toBeVisible()

  // act
  await FileSystem.readFile(`${control}/reject/rename/workspace/d.txt`)
  await dropping

  // assert
  await dialog.shouldHaveBeenCalledWith('provider failed late')
  const rows = Locator('.TreeItem')
  await expect(movingLabel).toBeHidden()
  const names = ['a', 'b', 'b1.txt', 'c', 'd.txt', 'e.txt']
  await expect(rows).toHaveCount(names.length)
  for (const [index, name] of names.entries()) {
    const row = rows.nth(index)
    await expect(row).toHaveAttribute('aria-label', name)
  }
}
