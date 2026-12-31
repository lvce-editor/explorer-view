import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-provider-hang-cut-paste-late'

export const test: Test = async ({ ClipBoard, expect, Explorer, Extension, FileSystem, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  const control = 'extension-host://faults:///.control'
  await Workspace.setUri(root)
  await ClipBoard.enableMemoryClipBoard()
  await FileSystem.readFile(`${control}/hang-once/rename/workspace/d.txt`)
  await Explorer.focusIndex(3)
  await Explorer.handleCut()
  await Explorer.focusIndex(2)
  const pasting = Explorer.handlePaste()

  // act
  await Explorer.handleClick(1)

  // assert
  const file = Locator('.TreeItem[aria-label="d.txt"]')
  await expect(file).toBeVisible()

  // act
  await FileSystem.readFile(`${control}/release/rename/workspace/d.txt`)
  await pasting

  // assert
  const cutLabel = Locator('.LabelCut')
  await expect(cutLabel).toHaveCount(0)
  const rows = Locator('.TreeItem')
  const names = ['a', 'b', 'b1.txt', 'c', 'e.txt']
  await expect(rows).toHaveCount(names.length)
  for (const [index, name] of names.entries()) {
    const row = rows.nth(index)
    await expect(row).toHaveAttribute('aria-label', name)
  }
}
