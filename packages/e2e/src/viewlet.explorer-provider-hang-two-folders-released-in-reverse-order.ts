import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-provider-hang-two-folders-released-in-reverse-order'

export const test: Test = async ({ expect, Explorer, Extension, FileSystem, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  const control = 'extension-host://faults:///.control'
  await Workspace.setUri(root)
  await FileSystem.readFile(`${control}/hang-once/readDirWithFileTypes/workspace/a`)
  await FileSystem.readFile(`${control}/hang-once/readDirWithFileTypes/workspace/b`)
  const expandingA = Explorer.handleClick(0)
  const expandingB = Explorer.handleClick(1)

  // act
  await FileSystem.readFile(`${control}/release/readDirWithFileTypes/workspace/b`)
  await expandingB
  await FileSystem.readFile(`${control}/release/readDirWithFileTypes/workspace/a`)
  await expandingA

  // assert
  const rows = Locator('.TreeItem')
  const b = Locator('.TreeItem[aria-label="b"]')
  await expect(b).toHaveId('TreeItemActive')
  const names = ['a', 'nested', 'a1.txt', 'a2.txt', 'b', 'b1.txt', 'c', 'd.txt', 'e.txt']
  await expect(rows).toHaveCount(names.length)
  for (const [index, name] of names.entries()) {
    const row = rows.nth(index)
    await expect(row).toHaveAttribute('aria-label', name)
  }
}
