import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-drop-same-file-twice-moves-it-once'

export const test: Test = async ({ expect, Explorer, Extension, FileSystem, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  await Workspace.setUri(root)

  // act
  const first = Explorer.handleDropIndex([], [`${root}/d.txt`], 2)
  const second = Explorer.handleDropIndex([], [`${root}/d.txt`], 1)
  await first
  let error: unknown
  try {
    await second
  } catch (dropError) {
    error = dropError
  }

  // assert
  if (!String(error).includes('Dragged item no longer exists')) {
    throw new Error(`Expected second drop to fail but got ${String(error)}`)
  }
  const rows = Locator('.TreeItem')
  const names = ['a', 'b', 'c', 'd.txt', 'e.txt']
  await expect(rows).toHaveCount(names.length)
  for (const [index, name] of names.entries()) {
    const row = rows.nth(index)
    await expect(row).toHaveAttribute('aria-label', name)
  }
  const control = 'extension-host://faults:///.control'
  await FileSystem.readFile(`${control}/expect-content-d/readFile/workspace/c/d.txt`)
}
