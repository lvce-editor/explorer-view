import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-race-double-click-escape'

// Skip reason: This scenario requires the integrated explorer and workspace filesystem fixtures.
export const skip = 1

export const test: Test = async ({ expect, Explorer, FileSystem, Locator, Workspace }) => {
  // arrange
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.writeFile(`${tmpDir}/file1.txt`, 'content 1')
  await Workspace.setUri(tmpDir)

  // act: double-click on empty space creates a new file input, escape cancels it — both fire concurrently
  await Promise.all([Explorer.handleDoubleClick(20, 100), Explorer.handleEscape()])

  // assert: explorer should be stable — either input is visible (double-click won) or hidden (escape won), but not both
  const items = Locator('.TreeItem')
  await expect(items).toHaveCount(1)
}
