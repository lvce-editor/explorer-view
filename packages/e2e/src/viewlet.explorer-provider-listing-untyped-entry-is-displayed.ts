import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-provider-listing-untyped-entry-is-displayed'

export const test: Test = async ({ expect, Explorer, Extension, FileSystem, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  const control = 'extension-host://faults:///.control'
  await Workspace.setUri(root)
  await FileSystem.readFile(`${control}/listing-untyped/readDirWithFileTypes/workspace/b`)

  // act
  await Explorer.handleClick(1)
  await Explorer.focusLast()

  // assert
  const rows = Locator('.TreeItem')
  const untyped = Locator('.TreeItem[aria-label="untyped"]')
  const last = Locator('.TreeItem[aria-label="e.txt"]')
  await expect(untyped).toBeVisible()
  await expect(last).toHaveId('TreeItemActive')
  await expect(rows).toHaveCount(7)
}
