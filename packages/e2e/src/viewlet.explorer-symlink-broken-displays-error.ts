import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-symlink-broken-displays-error'

// Skip reason: This scenario requires the integrated explorer and workspace filesystem fixtures.
export const skip = 1

export const test: Test = async ({ expect, Explorer, FileSystem, Locator, Workspace }) => {
  // arrange
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.symlink(`${tmpDir}/missing.txt`, `${tmpDir}/broken.txt`)
  await Workspace.setUri(tmpDir)

  // act
  await Explorer.focusFirst()
  await Explorer.clickCurrent()

  // assert
  const broken = Locator('.TreeItem[aria-label="broken.txt"]')
  const error = Locator('.Explorer .ErrorMessage')
  await expect(broken).toBeVisible()
  await expect(error).toBeVisible()
}
