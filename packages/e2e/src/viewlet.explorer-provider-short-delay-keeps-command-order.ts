import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-provider-short-delay-keeps-command-order'

export const test: Test = async ({ expect, Explorer, Extension, FileSystem, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  const control = 'extension-host://faults:///.control'
  await Workspace.setUri(root)
  await FileSystem.readFile(`${control}/hang-once/readDirWithFileTypes/workspace/a`)
  await Explorer.focusIndex(0)

  // act
  const expanding = Explorer.handleArrowRight()
  const focusingChild = Explorer.handleArrowRight()
  await FileSystem.readFile(`${control}/release/readDirWithFileTypes/workspace/a`)
  await expanding
  await focusingChild

  // assert
  const child = Locator('.TreeItem[aria-label="nested"]')
  await expect(child).toHaveId('TreeItemActive')
}
