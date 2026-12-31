import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-drop-keeps-other-folders-expanded'

export const test: Test = async ({ expect, Explorer, Extension, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  await Workspace.setUri(root)
  await Explorer.expandRecursively()

  // act
  await Explorer.handleDropIndex([], [`${root}/d.txt`], 7)

  // assert
  const rows = Locator('.TreeItem')
  const names = ['a', 'nested', 'deep.txt', 'a1.txt', 'a2.txt', 'b', 'b1.txt', 'c', 'd.txt', 'e.txt']
  await expect(rows).toHaveCount(names.length)
  for (const [index, name] of names.entries()) {
    const row = rows.nth(index)
    await expect(row).toHaveAttribute('aria-label', name)
  }
  const moved = Locator('.TreeItem[aria-label="d.txt"]')
  await expect(moved).toHaveAttribute('aria-level', '2')
}
