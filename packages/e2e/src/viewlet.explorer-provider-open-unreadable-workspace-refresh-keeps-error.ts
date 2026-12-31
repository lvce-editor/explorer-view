import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-provider-open-unreadable-workspace-refresh-keeps-error'

export const test: Test = async ({ expect, Explorer, Extension, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  await Workspace.setUri('extension-host://faults:///unreadable')

  // act
  await Explorer.refresh()
  await Explorer.newFile()

  // assert
  const error = Locator('.Explorer .WelcomeMessage')
  await expect(error).toContainText('Provider failed')
  const rows = Locator('.TreeItem')
  await expect(rows).toHaveCount(0)
}
