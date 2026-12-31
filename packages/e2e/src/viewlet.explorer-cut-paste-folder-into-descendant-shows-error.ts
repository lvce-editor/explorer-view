import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-cut-paste-folder-into-descendant-shows-error'

export const test: Test = async ({ ClipBoard, Dialog, expect, Explorer, Extension, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  await Workspace.setUri(root)
  await using dialog = await Dialog.mockConfirm({ mockReturnValue: true })
  await ClipBoard.enableMemoryClipBoard()
  await Explorer.handleClick(0)
  await Explorer.handleCut()
  await Explorer.focusIndex(1)

  // act
  await Explorer.handlePaste()

  // assert
  await dialog.shouldHaveBeenCalledWith('Cannot move folder a into a subfolder of itself')
  const rows = Locator('.TreeItem')
  const nested = Locator('.TreeItem[aria-label="nested"]')
  await expect(nested).toBeVisible()
  await expect(rows).toHaveCount(8)
}
