import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-provider-hang-drop-keeps-explorer-usable'

export const test: Test = async ({ expect, Explorer, Extension, FileSystem, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  const control = 'extension-host://faults:///.control'
  await Workspace.setUri(root)
  await FileSystem.readFile(`${control}/hang-once/rename/workspace/d.txt`)
  const dropping = Explorer.handleDropIndex([], [`${root}/d.txt`], 2)

  // act
  await Explorer.handleClick(1)

  // assert
  const movingLabel = Locator('.TreeItem[aria-label="d.txt"] .LabelCut')
  const rows = Locator('.TreeItem')
  await expect(movingLabel).toBeVisible()
  await expect(rows).toHaveCount(6)

  // act
  await FileSystem.readFile(`${control}/release/rename/workspace/d.txt`)
  await dropping

  // assert
  await expect(movingLabel).toBeHidden()
  const names = ['a', 'b', 'b1.txt', 'c', 'd.txt', 'e.txt']
  await expect(rows).toHaveCount(names.length)
  for (const [index, name] of names.entries()) {
    const row = rows.nth(index)
    await expect(row).toHaveAttribute('aria-label', name)
  }
  await FileSystem.readFile(`${control}/expect-content-d/readFile/workspace/c/d.txt`)
}
