import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-drop-while-renaming-other-file'

export const test: Test = async ({ expect, Explorer, Extension, FileSystem, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  const control = 'extension-host://faults:///.control'
  await Workspace.setUri(root)
  await Explorer.focusIndex(4)
  await Explorer.renameDirent()
  await Explorer.updateEditingValue('z.txt')

  // act
  await Explorer.handleDropIndex([], [`${root}/d.txt`], 1)

  // assert
  const moved = Locator('.TreeItem[aria-label="d.txt"]')
  await expect(moved).toBeVisible()
  await FileSystem.readFile(`${control}/expect-content-d/readFile/workspace/b/d.txt`)
}
