import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-drop-files-with-same-name-moves-nothing'

export const test: Test = async ({ ComponentState, Dialog, DragAndDrop, expect, Explorer, Extension, FileSystem, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  await Workspace.setUri(root)
  await using dialog = await Dialog.mockConfirm({ mockReturnValue: true })
  await FileSystem.writeFile(`${root}/b/a1.txt`, 'other')
  await Explorer.handleClick(1)
  await Explorer.handleClick(0)
  const dropId = await DragAndDrop.createDropSession([{ kind: 'string', type: 'text/uri-list', value: `${root}/a/a1.txt\n${root}/b/a1.txt` }])

  // act
  const { uid } = await ComponentState.getComponent('Explorer')
  const { itemHeight, y } = await ComponentState.getState<{ readonly itemHeight: number; readonly y: number }>(uid)
  await Explorer.handleDrop(0, y + 7 * itemHeight, dropId)

  // assert
  await dialog.shouldHaveBeenCalledWith('A file or folder a1.txt already exists at this location. Please choose a different name.')
  const rows = Locator('.TreeItem')
  const names = ['a', 'nested', 'a1.txt', 'a2.txt', 'b', 'a1.txt', 'b1.txt', 'c', 'd.txt', 'e.txt']
  await expect(rows).toHaveCount(names.length)
  for (const [index, name] of names.entries()) {
    const row = rows.nth(index)
    await expect(row).toHaveAttribute('aria-label', name)
  }
}
