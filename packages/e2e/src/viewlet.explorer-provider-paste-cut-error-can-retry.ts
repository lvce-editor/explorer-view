import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-provider-paste-cut-error-can-retry'

export const test: Test = async ({ ClipBoard, Dialog, expect, Explorer, Extension, FileSystem, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  const control = 'extension-host://faults:///.control'
  await Workspace.setUri(root)
  await using dialog = await Dialog.mockConfirm({ mockReturnValue: true })
  await ClipBoard.enableMemoryClipBoard()
  await FileSystem.readFile(`${control}/error-once/rename/workspace/d.txt`)
  await Explorer.focusIndex(3)
  await Explorer.handleCut()
  await Explorer.focusIndex(1)

  // act
  await Explorer.handlePaste()

  // assert
  await dialog.shouldHaveBeenCalledWith('Error: provider failed Error code: E_EXPLORER_FILE_OPERATION_FAILED.')
  const cutLabel = Locator('.TreeItem[aria-label="d.txt"] .LabelCut')
  await expect(cutLabel).toBeVisible()

  // act
  await Explorer.handlePaste()

  // assert
  const rows = Locator('.TreeItem')
  const names = ['a', 'b', 'c', 'e.txt']
  await expect(rows).toHaveCount(names.length)
  for (const [index, name] of names.entries()) {
    const row = rows.nth(index)
    await expect(row).toHaveAttribute('aria-label', name)
  }
  await FileSystem.readFile(`${control}/expect-content-d/readFile/workspace/b/d.txt`)
}
