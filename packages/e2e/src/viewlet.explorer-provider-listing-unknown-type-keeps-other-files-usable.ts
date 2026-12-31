import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-provider-listing-unknown-type-keeps-other-files-usable'

export const test: Test = async ({ expect, Explorer, Extension, FileSystem, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  const control = 'extension-host://faults:///.control'
  await Workspace.setUri(root)
  await FileSystem.readFile(`${control}/listing-unknown-type/readDirWithFileTypes/workspace/b`)

  // act
  await Explorer.handleClick(1)
  await Explorer.focusIndex(2)
  await Explorer.focusNext()

  // assert
  const rows = Locator('.TreeItem')
  const unknown = Locator('.TreeItem[aria-label="unknown"]')
  const valid = Locator('.TreeItem[aria-label="valid.txt"]')
  await expect(unknown).toBeVisible()
  await expect(valid).toBeVisible()
  await expect(valid).toHaveId('TreeItemActive')
  await expect(rows).toHaveCount(7)
}
