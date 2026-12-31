import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-provider-hang-new-file-does-not-open-input-late'

export const test: Test = async ({ expect, Explorer, Extension, FileSystem, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  const control = 'extension-host://faults:///.control'
  await Workspace.setUri(root)
  await FileSystem.readFile(`${control}/hang-once/readDirWithFileTypes/workspace/a`)
  await Explorer.focusIndex(0)
  const creating = Explorer.newFile()
  await Explorer.focusIndex(4)

  // act
  await FileSystem.readFile(`${control}/release/readDirWithFileTypes/workspace/a`)
  await creating

  // assert
  const input = Locator('.Explorer input')
  const rows = Locator('.TreeItem')
  const focused = Locator('.TreeItem[aria-label="e.txt"]')
  await expect(input).toHaveCount(0)
  await expect(focused).toHaveId('TreeItemActive')
  await expect(rows).toHaveCount(5)
}
