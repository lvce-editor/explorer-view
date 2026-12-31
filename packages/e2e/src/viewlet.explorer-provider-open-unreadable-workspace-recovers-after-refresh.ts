import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-provider-open-unreadable-workspace-recovers-after-refresh'

export const test: Test = async ({ expect, Explorer, Extension, FileSystem, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const control = 'extension-host://faults:///.control'
  await Workspace.setUri('extension-host://faults:///unreadable')
  const error = Locator('.Explorer .WelcomeMessage')
  await expect(error).toContainText('Provider failed')

  // act
  await FileSystem.readFile(`${control}/reset`)
  await Explorer.refresh()

  // assert
  const file = Locator('.TreeItem[aria-label="file.txt"]')
  await expect(error).toBeHidden()
  await expect(file).toBeVisible()
}
