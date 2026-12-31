import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-create-file-keeps-expanded-sibling-folders'

export const test: Test = async ({ expect, Explorer, Extension, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  await Workspace.setUri(root)
  await Explorer.handleClick(2)
  await Explorer.handleClick(0)
  await Explorer.focusNone()
  await Explorer.newFile()
  await Explorer.updateEditingValue('new.txt')

  // act
  await Explorer.acceptEdit()
  await Explorer.refresh()

  // assert
  const rows = Locator('.TreeItem')
  const a = Locator('.TreeItem[aria-label="a"]')
  const empty = Locator('.TreeItem[aria-label="c"]')
  await expect(a).toHaveAttribute('aria-expanded', 'true')
  await expect(empty).toHaveAttribute('aria-expanded', 'true')
  const names = ['a', 'nested', 'a1.txt', 'a2.txt', 'b', 'c', 'd.txt', 'e.txt', 'new.txt']
  await expect(rows).toHaveCount(names.length)
  for (const [index, name] of names.entries()) {
    const row = rows.nth(index)
    await expect(row).toHaveAttribute('aria-label', name)
  }
}
