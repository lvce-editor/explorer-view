import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-drop-nothing-on-root-keeps-rows'

export const test: Test = async ({ expect, Explorer, Extension, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  await Workspace.setUri(root)
  await Explorer.handleClick(1)
  await Explorer.handleDragOverIndex(-1)

  // act
  await Explorer.handleDropIndex([], [], -1)

  // assert
  const dropTarget = Locator('.DropTarget')
  await expect(dropTarget).toHaveCount(0)
  const rows = Locator('.TreeItem')
  const names = ['a', 'b', 'b1.txt', 'c', 'd.txt', 'e.txt']
  await expect(rows).toHaveCount(names.length)
  for (const [index, name] of names.entries()) {
    const row = rows.nth(index)
    await expect(row).toHaveAttribute('aria-label', name)
  }
}
