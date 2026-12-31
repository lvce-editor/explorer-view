import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-drop-deleted-file-removes-row'

export const test: Test = async ({ Dialog, DragAndDrop, expect, Explorer, Extension, FileSystem, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  const control = 'extension-host://faults:///.control'
  await Workspace.setUri(root)
  await using dialog = await Dialog.mockConfirm({ mockReturnValue: true })
  await FileSystem.readFile(`${control}/missing/rename/workspace/d.txt`)
  const dropId = await DragAndDrop.createDropSession([{ kind: 'string', type: 'text/uri-list', value: `${root}/d.txt` }])

  // act
  await Explorer.handleDrop(0, 0, dropId)

  // assert
  await dialog.shouldHaveBeenCalledWith('ENOENT: /workspace/d.txt')
  const movingLabel = Locator('.LabelCut')
  await expect(movingLabel).toHaveCount(0)

  // act
  await FileSystem.remove(`${root}/d.txt`)

  // assert
  const rows = Locator('.TreeItem')
  const names = ['a', 'b', 'c', 'e.txt']
  await expect(rows).toHaveCount(names.length)
  for (const [index, name] of names.entries()) {
    const row = rows.nth(index)
    await expect(row).toHaveAttribute('aria-label', name)
  }
}
