import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-provider-hang-expanded-folder-create-file'

export const test: Test = async ({ expect, Explorer, Extension, FileSystem, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  const control = 'extension-host://faults:///.control'
  await Workspace.setUri(root)
  await Explorer.handleClick(0)
  await Explorer.focusNone()
  await Explorer.newFile()
  await Explorer.updateEditingValue('new.txt')
  await FileSystem.readFile(`${control}/hang-once/readDirWithFileTypes/workspace/a`)

  // act
  await Explorer.acceptEdit()

  // assert
  const rows = Locator('.TreeItem')
  const created = Locator('.TreeItem[aria-label="new.txt"]')
  await expect(created).toBeVisible()
  const names = ['a', 'nested', 'a1.txt', 'a2.txt', 'b', 'c', 'd.txt', 'e.txt', 'new.txt']
  await expect(rows).toHaveCount(names.length)
  for (const [index, name] of names.entries()) {
    const row = rows.nth(index)
    await expect(row).toHaveAttribute('aria-label', name)
  }

  // act
  await FileSystem.readFile(`${control}/release/readDirWithFileTypes/workspace/a`)

  // assert
  await expect(rows).toHaveCount(9)
}
