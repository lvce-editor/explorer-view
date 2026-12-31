import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-provider-paste-copy-unreadable-target'

export const test: Test = async ({ ClipBoard, Dialog, expect, Explorer, Extension, FileSystem, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  const control = 'extension-host://faults:///.control'
  await Workspace.setUri(root)
  await using dialog = await Dialog.mockConfirm({ mockReturnValue: true })
  await ClipBoard.enableMemoryClipBoard()
  await FileSystem.readFile(`${control}/error/readDirWithFileTypes/workspace/b`)
  await Explorer.focusIndex(3)
  await Explorer.handleCopy()
  await Explorer.focusIndex(1)

  // act
  await Explorer.handlePaste()

  // assert
  await dialog.shouldHaveBeenCalledWith('provider failed')
  const rows = Locator('.TreeItem')
  const target = Locator('.TreeItem[aria-label="b"]')
  await expect(target).toHaveAttribute('aria-expanded', 'false')
  await expect(target).toHaveId('TreeItemActive')
  await expect(rows).toHaveCount(5)
}
