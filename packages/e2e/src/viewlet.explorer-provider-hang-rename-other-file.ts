import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-provider-hang-rename-other-file'

export const test: Test = async ({ expect, Explorer, Extension, FileSystem, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  const control = 'extension-host://faults:///.control'
  await Workspace.setUri(root)
  await FileSystem.readFile(`${control}/hang-once/readDirWithFileTypes/workspace/a`)
  const expanding = Explorer.handleClick(0)
  await Explorer.focusIndex(3)

  // act
  await Explorer.renameDirent()
  await Explorer.updateEditingValue('z.txt')
  await Explorer.acceptEdit()

  // assert
  const renamed = Locator('.TreeItem[aria-label="z.txt"]')
  await expect(renamed).toHaveId('TreeItemActive')

  // act
  await FileSystem.readFile(`${control}/release/readDirWithFileTypes/workspace/a`)
  await expanding

  // assert
  const rows = Locator('.TreeItem')
  await expect(renamed).toHaveId('TreeItemActive')
  const names = ['a', 'nested', 'a1.txt', 'a2.txt', 'b', 'c', 'e.txt', 'z.txt']
  await expect(rows).toHaveCount(names.length)
  for (const [index, name] of names.entries()) {
    const row = rows.nth(index)
    await expect(row).toHaveAttribute('aria-label', name)
  }
}
