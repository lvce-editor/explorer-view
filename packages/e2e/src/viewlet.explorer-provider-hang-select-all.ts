import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-provider-hang-select-all'

export const test: Test = async ({ expect, Explorer, Extension, FileSystem, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  const control = 'extension-host://faults:///.control'
  await Workspace.setUri(root)
  await FileSystem.readFile(`${control}/hang-once/readDirWithFileTypes/workspace/a`)
  const expanding = Explorer.handleClick(0)

  // act
  await Explorer.selectAll()

  // assert
  const selected = Locator('.TreeItem[aria-selected="true"]')
  await expect(selected).toHaveCount(5)

  // act
  await FileSystem.readFile(`${control}/release/readDirWithFileTypes/workspace/a`)
  await expanding

  // assert
  const rows = Locator('.TreeItem')
  await expect(rows).toHaveCount(8)
}
