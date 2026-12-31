import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-provider-hang-refresh-keeps-rows'

export const test: Test = async ({ expect, Explorer, Extension, FileSystem, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  const control = 'extension-host://faults:///.control'
  await Workspace.setUri(root)
  await FileSystem.readFile(`${control}/hang-once/readDirWithFileTypes/workspace`)
  const refreshing = Explorer.refresh()

  // act
  await Explorer.handleClick(1)

  // assert
  const rows = Locator('.TreeItem')
  const names = ['a', 'b', 'b1.txt', 'c', 'd.txt', 'e.txt']
  await expect(rows).toHaveCount(names.length)
  for (const [index, name] of names.entries()) {
    const row = rows.nth(index)
    await expect(row).toHaveAttribute('aria-label', name)
  }

  // act
  await FileSystem.readFile(`${control}/release/readDirWithFileTypes/workspace`)
  await refreshing

  // assert
  await expect(rows).toHaveCount(6)
}
