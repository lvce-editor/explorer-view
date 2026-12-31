import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-drop-below-last-item-moves-to-root'

export const test: Test = async ({ ComponentState, DragAndDrop, expect, Explorer, Extension, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  await Workspace.setUri(root)
  await Explorer.handleClick(1)
  const dropId = await DragAndDrop.createDropSession([{ kind: 'string', type: 'text/uri-list', value: `${root}/b/b1.txt` }])

  // act
  const { uid } = await ComponentState.getComponent('Explorer')
  const { itemHeight, y } = await ComponentState.getState<{ readonly itemHeight: number; readonly y: number }>(uid)
  await Explorer.handleDrop(0, y + 6.5 * itemHeight, dropId)

  // assert
  const rows = Locator('.TreeItem')
  const names = ['a', 'b', 'c', 'b1.txt', 'd.txt', 'e.txt']
  await expect(rows).toHaveCount(names.length)
  for (const [index, name] of names.entries()) {
    const row = rows.nth(index)
    await expect(row).toHaveAttribute('aria-label', name)
  }
}
