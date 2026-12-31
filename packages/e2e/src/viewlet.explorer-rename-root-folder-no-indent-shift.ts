import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-rename-root-folder-no-indent-shift'

// Skip reason: This scenario requires the integrated explorer and workspace filesystem fixtures.
export const skip = 1

export const test: Test = async ({ expect, Explorer, Extension, FileSystem, IconTheme, Locator, Settings, Workspace }) => {
  // arrange
  await Settings.update({
    'explorer.useChevrons': true,
  })
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.mkdir(`${tmpDir}/folder-a`)
  await FileSystem.writeFile(`${tmpDir}/file.txt`, '')
  const extensionUri = import.meta.resolve('../fixtures/sample.icon-theme')
  await using _extension = await Extension.addWebExtension(extensionUri)
  await Workspace.setUri(tmpDir)
  await IconTheme.setIconTheme('test-icon-theme')

  const folder = Locator('.TreeItem').nth(0)
  await expect(folder).toHaveText('folder-a')

  // act
  await Explorer.focusIndex(0)

  // assert
  await expect(folder).toHaveJSProperty('className', 'TreeItem Indent-12 TreeItemActive')

  // act
  await Explorer.renameDirent()

  // assert
  const inputBox = Locator('input')
  await expect(inputBox).toBeVisible()
  await expect(folder).toHaveJSProperty('className', 'TreeItem Indent-12 TreeItemActive')
}
