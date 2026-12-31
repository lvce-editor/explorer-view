import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-cut-paste-file-into-own-folder-keeps-file'

export const test: Test = async ({ ClipBoard, expect, Explorer, Extension, FileSystem, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  const control = 'extension-host://faults:///.control'
  await Workspace.setUri(root)
  await ClipBoard.enableMemoryClipBoard()
  await Explorer.focusIndex(3)
  await Explorer.handleCut()
  await Explorer.focusIndex(4)

  // act
  await Explorer.handlePaste()

  // assert
  const rows = Locator('.TreeItem')
  const cutLabel = Locator('.LabelCut')
  const file = Locator('.TreeItem[aria-label="d.txt"]')
  await expect(file).toHaveId('TreeItemActive')
  await expect(cutLabel).toHaveCount(0)
  const names = ['a', 'b', 'c', 'd.txt', 'e.txt']
  await expect(rows).toHaveCount(names.length)
  for (const [index, name] of names.entries()) {
    const row = rows.nth(index)
    await expect(row).toHaveAttribute('aria-label', name)
  }
  await FileSystem.readFile(`${control}/expect-content-d/readFile/workspace/d.txt`)
}
