import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-drop-nested-folder-on-root'

export const test: Test = async ({ expect, Explorer, Extension, FileSystem, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  const control = 'extension-host://faults:///.control'
  await Workspace.setUri(root)
  await Explorer.handleClick(0)

  // act
  await Explorer.handleDropIndex([], [`${root}/a/nested`], -1)

  // assert
  const rows = Locator('.TreeItem')
  const names = ['a', 'a1.txt', 'a2.txt', 'b', 'c', 'nested', 'd.txt', 'e.txt']
  await expect(rows).toHaveCount(names.length)
  for (const [index, name] of names.entries()) {
    const row = rows.nth(index)
    await expect(row).toHaveAttribute('aria-label', name)
  }
  await FileSystem.readFile(`${control}/expect-content-deep/readFile/workspace/nested/deep.txt`)
}
