import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-provider-hang-create-file-accept-twice-creates-once'

export const test: Test = async ({ expect, Explorer, Extension, FileSystem, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  const control = 'extension-host://faults:///.control'
  await Workspace.setUri(root)
  await FileSystem.readFile(`${control}/hang-once/writeFile/workspace/new.txt`)
  await Explorer.focusNone()
  await Explorer.newFile()
  await Explorer.updateEditingValue('new.txt')
  const accepting = Explorer.acceptEdit()

  // act
  await Explorer.acceptEdit()
  await FileSystem.readFile(`${control}/release/writeFile/workspace/new.txt`)
  await accepting

  // assert
  await FileSystem.readFile(`${control}/expect-count-1/writeFile/workspace/new.txt`)
  const input = Locator('.Explorer input')
  const rows = Locator('.TreeItem')
  await expect(input).toHaveCount(0)
  const names = ['a', 'b', 'c', 'd.txt', 'e.txt', 'new.txt']
  await expect(rows).toHaveCount(names.length)
  for (const [index, name] of names.entries()) {
    const row = rows.nth(index)
    await expect(row).toHaveAttribute('aria-label', name)
  }
}
