import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-ignored-file-decoration-removed'

// With --reuse-page this runs after the invalid-null and invalid-object tests.
// Their extensions provide this file system, so it must not be available anymore.
export const test: Test = async ({ expect, Locator, Workspace }) => {
  // act
  await Workspace.setUri('extension-host://xyz://')

  // assert
  const error = Locator('.Explorer .WelcomeMessage')
  await expect(error).toBeVisible()
  await expect(error).toContainText('Could not open folder.')
}
