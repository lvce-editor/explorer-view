import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-cut-paste-with-focused-file-uses-its-folder'

export const test: Test = async ({ ClipBoard, expect, Explorer, Extension, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  await Workspace.setUri(root)
  await ClipBoard.enableMemoryClipBoard()
  await Explorer.handleClick(1)
  await Explorer.focusIndex(4)
  await Explorer.handleCut()
  await Explorer.focusIndex(2)

  // act
  await Explorer.handlePaste()

  // assert
  const rows = Locator('.TreeItem')
  const moved = Locator('.TreeItem[aria-label="d.txt"]')
  await expect(moved).toHaveId('TreeItemActive')
  const names = ['a', 'b', 'b1.txt', 'd.txt', 'c', 'e.txt']
  await expect(rows).toHaveCount(names.length)
  for (const [index, name] of names.entries()) {
    const row = rows.nth(index)
    await expect(row).toHaveAttribute('aria-label', name)
  }
}
