import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-provider-paste-copy-unsupported'

export const test: Test = async ({ ClipBoard, Dialog, expect, Explorer, Extension, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  await Workspace.setUri(root)
  await using dialog = await Dialog.mockConfirm({ mockReturnValue: true })
  await ClipBoard.enableMemoryClipBoard()
  await Explorer.focusIndex(3)
  await Explorer.handleCopy()
  await Explorer.focusIndex(1)

  // act
  await Explorer.handlePaste()

  // assert
  await dialog.shouldHaveBeenCalledWith('TypeError: fileSystem.copy is not a function Error code: E_EXPLORER_FILE_OPERATION_FAILED.')
  const rows = Locator('.TreeItem')
  const names = ['a', 'b', 'c', 'd.txt', 'e.txt']
  await expect(rows).toHaveCount(names.length)
  for (const [index, name] of names.entries()) {
    const row = rows.nth(index)
    await expect(row).toHaveAttribute('aria-label', name)
  }
}
