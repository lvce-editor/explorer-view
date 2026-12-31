import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-provider-hang-late-folder-keeps-rename-input'

export const test: Test = async ({ expect, Explorer, Extension, FileSystem, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  const control = 'extension-host://faults:///.control'
  await Workspace.setUri(root)
  await FileSystem.readFile(`${control}/hang-once/readDirWithFileTypes/workspace/a`)
  const expanding = Explorer.handleClick(0)
  await Explorer.focusIndex(3)
  await Explorer.renameDirent()
  await Explorer.updateEditingValue('typed.txt')

  // act
  await FileSystem.readFile(`${control}/release/readDirWithFileTypes/workspace/a`)
  await expanding

  // assert
  const input = Locator('.Explorer input')
  await expect(input).toBeVisible()

  // act
  await Explorer.acceptEdit()

  // assert
  const renamed = Locator('.TreeItem[aria-label="typed.txt"]')
  await expect(renamed).toHaveId('TreeItemActive')
}
