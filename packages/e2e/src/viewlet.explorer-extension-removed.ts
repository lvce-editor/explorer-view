import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-extension-removed'

export const test: Test = async ({ expect, Extension, Locator, Workspace }) => {
  // arrange
  const uri = import.meta.resolve('../fixtures/sample.source-control-decoration-invalid-null')
  const workspaceUri = 'extension-host://xyz://'
  const item = Locator('.TreeItem[aria-label="a"]')
  const error = Locator('.Explorer .WelcomeMessage')
  {
    await using _extension = await Extension.addWebExtension(uri)
    await Workspace.setUri(workspaceUri)
    await expect(item).toBeVisible()
  }

  // act
  await Workspace.setUri(workspaceUri)

  // assert
  await expect(error).toBeVisible()
  await expect(error).toContainText('Could not open folder.')
  await expect(item).toBeHidden()
}
