import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-provider-refresh-missing-root-clears-rows'

export const test: Test = async ({ expect, Explorer, Extension, FileSystem, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  const control = 'extension-host://faults:///.control'
  await Workspace.setUri(root)
  await FileSystem.readFile(`${control}/missing/readDirWithFileTypes/workspace`)

  // act
  await Explorer.refresh()

  // assert
  const rows = Locator('.TreeItem')
  await expect(rows).toHaveCount(0)

  // act
  await FileSystem.readFile(`${control}/reset`)
  await Explorer.refresh()

  // assert
  await expect(rows).toHaveCount(5)
}
