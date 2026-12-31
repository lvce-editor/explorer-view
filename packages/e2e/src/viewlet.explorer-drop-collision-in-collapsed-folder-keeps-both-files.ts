import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-drop-collision-in-collapsed-folder-keeps-both-files'

export const test: Test = async ({ ComponentState, Dialog, DragAndDrop, expect, Explorer, Extension, FileSystem, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  const control = 'extension-host://faults:///.control'
  await Workspace.setUri(root)
  await using dialog = await Dialog.mockConfirm({ mockReturnValue: true })
  await FileSystem.writeFile(`${root}/b/d.txt`, 'other')
  const dropId = await DragAndDrop.createDropSession([{ kind: 'string', type: 'text/uri-list', value: `${root}/d.txt` }])

  // act
  const { uid } = await ComponentState.getComponent('Explorer')
  const { itemHeight, y } = await ComponentState.getState<{ readonly itemHeight: number; readonly y: number }>(uid)
  await Explorer.handleDrop(0, y + itemHeight, dropId)

  // assert
  await dialog.shouldHaveBeenCalledWith('A file or folder d.txt already exists at this location. Please choose a different name.')
  const rows = Locator('.TreeItem')
  await expect(rows).toHaveCount(5)
  await FileSystem.readFile(`${control}/expect-content-other/readFile/workspace/b/d.txt`)
  await FileSystem.readFile(`${control}/expect-content-d/readFile/workspace/d.txt`)
}
