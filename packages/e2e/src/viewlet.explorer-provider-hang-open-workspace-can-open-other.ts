import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-provider-hang-open-workspace-can-open-other'

export const test: Test = async ({ expect, Explorer, Extension, FileSystem, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.writeFile(`${tmpDir}/other.txt`, '')
  const opening = Workspace.setUri('extension-host://faults:///hanging')
  void opening

  // act
  await Workspace.setUri(tmpDir)
  await Explorer.focusFirst()

  // assert
  const rows = Locator('.TreeItem')
  const file = Locator('.TreeItem[aria-label="other.txt"]')
  await expect(file).toHaveId('TreeItemActive')
  await expect(rows).toHaveCount(1)
}
