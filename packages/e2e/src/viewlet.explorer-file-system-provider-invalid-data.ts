import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-file-system-provider-invalid-data'
// Skip reason: This scenario requires the integrated explorer and workspace filesystem fixtures.
export const skip = 1

export const test: Test = async ({ expect, Explorer, FileSystem, Locator, Workspace }) => {
  // arrange
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.writeFile(`${tmpDir}/file.txt`, 'content')
  await Workspace.setUri(tmpDir)

  // Mock file system provider to return invalid data (null/undefined entries)
  await FileSystem.setProviderInvalidData(true)

  // act & assert - Try to expand directory when provider returns invalid data
  await Explorer.focusIndex(0)
  await Explorer.expandRecursively()

  // Should handle invalid data gracefully and not crash
  const treeItems = Locator('.TreeItem')
  const firstItem = treeItems.nth(0)

  // Should still show valid items, ignoring invalid ones
  await expect(firstItem).toBeVisible()

  // Should not show broken UI elements
  const brokenItems = Locator('.TreeItem[aria-label*="undefined"], .TreeItem[aria-label*="null"]')
  await expect(brokenItems).toHaveCount(0)

  // Reset to normal data
  await FileSystem.setProviderInvalidData(false)
  await Explorer.refresh()

  // Should work normally after reset
  const fileItem = Locator('.TreeItem', { hasText: 'file.txt' })
  await expect(fileItem).toBeVisible()
}
