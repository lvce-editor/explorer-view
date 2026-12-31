import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-handle-icon-theme-change'

// Skip reason: This scenario requires the integrated explorer and workspace filesystem fixtures.
export const skip = 1

export const test: Test = async ({ BaseUrl, expect, Extension, FileSystem, IconTheme, Locator, Workspace }) => {
  // arrange
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.writeFile(`${tmpDir}/test.xyz`, 'test')
  await FileSystem.mkdir(`${tmpDir}/test-folder`)
  const extensionUri = import.meta.resolve('../fixtures/sample.icon-theme')
  await using _extension = await Extension.addWebExtension(extensionUri)
  await Workspace.setUri(tmpDir)

  // act
  await IconTheme.setIconTheme('test-icon-theme')

  // assert
  const iconFile = Locator('.TreeItem[aria-label="test.xyz"] .FileIcon')
  const baseUrl = BaseUrl.getBaseUrl()
  await expect(iconFile).toHaveAttribute('src', `${baseUrl}packages/extension-host-worker-tests/fixtures/sample.icon-theme/icons/default_file.svg`)
}
