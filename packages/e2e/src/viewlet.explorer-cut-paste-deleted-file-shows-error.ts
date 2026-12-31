import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-cut-paste-deleted-file-shows-error'

export const test: Test = async ({ ClipBoard, Dialog, expect, Explorer, Extension, FileSystem, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  await Workspace.setUri(root)
  await using dialog = await Dialog.mockConfirm({ mockReturnValue: true })
  await ClipBoard.enableMemoryClipBoard()
  await Explorer.focusIndex(3)
  await Explorer.handleCut()
  await FileSystem.remove(`${root}/d.txt`)
  await Explorer.focusIndex(1)

  // act
  await Explorer.handlePaste()

  // assert
  await dialog.shouldHaveBeenCalledWith('Error: ENOENT: /workspace/d.txt Error code: E_EXPLORER_FILE_OPERATION_FAILED.')
  const rows = Locator('.TreeItem')
  const names = ['a', 'b', 'c', 'e.txt']
  await expect(rows).toHaveCount(names.length)
  for (const [index, name] of names.entries()) {
    const row = rows.nth(index)
    await expect(row).toHaveAttribute('aria-label', name)
  }
}
