import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-provider-hang-expanded-folder-does-not-block-writes'

export const test: Test = async ({ expect, Explorer, Extension, FileSystem, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  const control = 'extension-host://faults:///.control'
  await Workspace.setUri(root)
  await Explorer.handleClick(0)
  await FileSystem.readFile(`${control}/hang/readDirWithFileTypes/workspace/a`)

  // act
  await FileSystem.writeFile(`${root}/f.txt`, 'f')
  await Explorer.focusLast()

  // assert
  await FileSystem.readFile(`${control}/expect-content-f/readFile/workspace/f.txt`)
  const rows = Locator('.TreeItem')
  await expect(rows).toHaveCount(8)

  // act
  await FileSystem.readFile(`${control}/reset`)
  await FileSystem.readFile(`${control}/release/readDirWithFileTypes/workspace/a`)
  await FileSystem.writeFile(`${root}/g.txt`, 'g')

  // assert
  const names = ['a', 'nested', 'a1.txt', 'a2.txt', 'b', 'c', 'd.txt', 'e.txt', 'f.txt', 'g.txt']
  await expect(rows).toHaveCount(names.length)
  for (const [index, name] of names.entries()) {
    const row = rows.nth(index)
    await expect(row).toHaveAttribute('aria-label', name)
  }
}
