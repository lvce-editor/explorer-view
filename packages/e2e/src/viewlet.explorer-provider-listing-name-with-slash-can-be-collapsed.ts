import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-provider-listing-name-with-slash-can-be-collapsed'

export const test: Test = async ({ expect, Explorer, Extension, FileSystem, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  const control = 'extension-host://faults:///.control'
  await Workspace.setUri(root)
  await FileSystem.readFile(`${control}/listing-slash/readDirWithFileTypes/workspace/a`)

  // act
  await Explorer.handleClick(0)

  // assert
  const rows = Locator('.TreeItem')
  const child = Locator('.TreeItem[aria-label="x/y.txt"]')
  await expect(child).toBeVisible()
  await expect(rows).toHaveCount(6)

  // act
  await Explorer.handleClick(0)

  // assert
  await expect(child).toBeHidden()
  await expect(rows).toHaveCount(5)
}
