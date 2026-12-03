import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-restore-expanded-folders-after-reload'

// Skip reason: This scenario requires the integrated explorer and workspace filesystem fixtures.
export const skip = 1

export const test: Test = async ({ expect, Explorer, FileSystem, Locator, Workspace }) => {
  // arrange
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.mkdir(`${tmpDir}/folder`)
  await FileSystem.writeFile(`${tmpDir}/folder/file.txt`, '')
  await Workspace.setUri(tmpDir)
  await Explorer.expandRecursively()
  const savedState = await Explorer.saveState()

  // act
  await Workspace.setUri('')
  await Workspace.setUri(tmpDir)
  await Explorer.restoreState(savedState)

  // assert
  const folder = Locator('.TreeItem[aria-label="folder"]')
  const file = Locator('.TreeItem[aria-label="file.txt"]')
  await expect(folder).toHaveAttribute('aria-expanded', 'true')
  await expect(file).toBeVisible()
}
