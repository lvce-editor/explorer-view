import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-drop-into-unreadable-folder-keeps-file'

export const test: Test = async ({ ComponentState, Dialog, DragAndDrop, expect, Explorer, Extension, FileSystem, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  const control = 'extension-host://faults:///.control'
  await Workspace.setUri(root)
  await using dialog = await Dialog.mockConfirm({ mockReturnValue: true })
  await FileSystem.readFile(`${control}/error/readDirWithFileTypes/workspace/b`)
  const dropId = await DragAndDrop.createDropSession([{ kind: 'string', type: 'text/uri-list', value: `${root}/d.txt` }])

  // act
  const { uid } = await ComponentState.getComponent('Explorer')
  const { itemHeight, y } = await ComponentState.getState<{ readonly itemHeight: number; readonly y: number }>(uid)
  await Explorer.handleDrop(0, y + itemHeight, dropId)

  // assert
  await dialog.shouldHaveBeenCalledWith('provider failed')
  const rows = Locator('.TreeItem')
  const names = ['a', 'b', 'c', 'd.txt', 'e.txt']
  await expect(rows).toHaveCount(names.length)
  for (const [index, name] of names.entries()) {
    const row = rows.nth(index)
    await expect(row).toHaveAttribute('aria-label', name)
  }
  await FileSystem.readFile(`${control}/expect-content-d/readFile/workspace/d.txt`)
}
