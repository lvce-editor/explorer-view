import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-drop-second-file-error-moves-first'

export const test: Test = async ({ Dialog, expect, Explorer, Extension, FileSystem, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  const control = 'extension-host://faults:///.control'
  await Workspace.setUri(root)
  await using dialog = await Dialog.mockConfirm({ mockReturnValue: true })
  await FileSystem.readFile(`${control}/error/rename/workspace/e.txt`)

  // act
  await Explorer.handleDropIndex([], [`${root}/d.txt`, `${root}/e.txt`], 1)

  // assert
  await dialog.shouldHaveBeenCalledWith('provider failed')
  const rows = Locator('.TreeItem')
  const movingLabel = Locator('.LabelCut')
  await expect(movingLabel).toHaveCount(0)
  const names = ['a', 'b', 'c', 'e.txt']
  await expect(rows).toHaveCount(names.length)
  for (const [index, name] of names.entries()) {
    const row = rows.nth(index)
    await expect(row).toHaveAttribute('aria-label', name)
  }
  await FileSystem.readFile(`${control}/expect-content-d/readFile/workspace/b/d.txt`)
}
