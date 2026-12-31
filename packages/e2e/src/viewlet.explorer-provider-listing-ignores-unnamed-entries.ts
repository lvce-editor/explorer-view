import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-provider-listing-ignores-unnamed-entries'

export const test: Test = async ({ expect, Explorer, Extension, FileSystem, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  const control = 'extension-host://faults:///.control'
  await Workspace.setUri(root)
  await FileSystem.readFile(`${control}/listing-unnamed/readDirWithFileTypes/workspace/c`)

  // act
  await Explorer.focusNone()
  await Explorer.expandRecursively()

  // assert
  const rows = Locator('.TreeItem')
  const names = ['a', 'nested', 'deep.txt', 'a1.txt', 'a2.txt', 'b', 'b1.txt', 'c', 'valid.txt', 'd.txt', 'e.txt']
  await expect(rows).toHaveCount(names.length)
  for (const [index, name] of names.entries()) {
    const row = rows.nth(index)
    await expect(row).toHaveAttribute('aria-label', name)
  }
}
