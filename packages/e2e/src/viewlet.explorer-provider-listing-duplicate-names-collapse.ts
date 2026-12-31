import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-provider-listing-duplicate-names-collapse'

export const test: Test = async ({ expect, Explorer, Extension, FileSystem, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  const control = 'extension-host://faults:///.control'
  await Workspace.setUri(root)
  await FileSystem.readFile(`${control}/listing-duplicates/readDirWithFileTypes/workspace/a`)

  // act
  await Explorer.handleClick(0)

  // assert
  const rows = Locator('.TreeItem')
  const names = ['a', 'same.txt', 'same.txt', 'b', 'c', 'd.txt', 'e.txt']
  await expect(rows).toHaveCount(names.length)
  for (const [index, name] of names.entries()) {
    const row = rows.nth(index)
    await expect(row).toHaveAttribute('aria-label', name)
  }

  // act
  await Explorer.handleClick(0)

  // assert
  await expect(rows).toHaveCount(5)
}
