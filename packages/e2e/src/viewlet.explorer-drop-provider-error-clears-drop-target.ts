import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-drop-provider-error-clears-drop-target'

export const test: Test = async ({ Dialog, DragAndDrop, expect, Explorer, Extension, FileSystem, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  const control = 'extension-host://faults:///.control'
  await Workspace.setUri(root)
  await using dialog = await Dialog.mockConfirm({ mockReturnValue: true })
  await FileSystem.readFile(`${control}/error/rename/workspace/d.txt`)
  const dropId = await DragAndDrop.createDropSession([{ kind: 'string', type: 'text/uri-list', value: `${root}/d.txt` }])
  await Explorer.handleDragOverIndex(0)

  // act
  await Explorer.handleDrop(0, 0, dropId)

  // assert
  await dialog.shouldHaveBeenCalledWith('provider failed')
  const dropTarget = Locator('.DropTarget')
  await expect(dropTarget).toHaveCount(0)
  const movingLabel = Locator('.LabelCut')
  await expect(movingLabel).toHaveCount(0)
  const rows = Locator('.TreeItem')
  await expect(rows).toHaveCount(5)
}
