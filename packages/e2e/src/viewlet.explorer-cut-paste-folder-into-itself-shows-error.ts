import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-cut-paste-folder-into-itself-shows-error'

export const test: Test = async ({ ClipBoard, Dialog, expect, Explorer, Extension, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  await Workspace.setUri(root)
  await using dialog = await Dialog.mockConfirm({ mockReturnValue: true })
  await ClipBoard.enableMemoryClipBoard()
  await Explorer.handleClick(0)
  await Explorer.handleCut()

  // act
  await Explorer.handlePaste()

  // assert
  await dialog.shouldHaveBeenCalledWith('Cannot move folder a into a subfolder of itself')
  const rows = Locator('.TreeItem')
  const names = ['a', 'nested', 'a1.txt', 'a2.txt', 'b', 'c', 'd.txt', 'e.txt']
  await expect(rows).toHaveCount(names.length)
  for (const [index, name] of names.entries()) {
    const row = rows.nth(index)
    await expect(row).toHaveAttribute('aria-label', name)
  }
}
