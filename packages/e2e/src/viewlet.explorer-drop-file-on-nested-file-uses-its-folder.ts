import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-drop-file-on-nested-file-uses-its-folder'

export const test: Test = async ({ expect, Explorer, Extension, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  await Workspace.setUri(root)
  await Explorer.handleClick(0)

  // act
  await Explorer.handleDropIndex([], [`${root}/d.txt`], 2)

  // assert
  const rows = Locator('.TreeItem')
  const names = ['a', 'nested', 'a1.txt', 'a2.txt', 'd.txt', 'b', 'c', 'e.txt']
  await expect(rows).toHaveCount(names.length)
  for (const [index, name] of names.entries()) {
    const row = rows.nth(index)
    await expect(row).toHaveAttribute('aria-label', name)
  }
}
