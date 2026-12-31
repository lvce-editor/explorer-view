import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-provider-slow-open-workspace-loads-late'

export const test: Test = async ({ expect, Explorer, Extension, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))

  // act
  await Workspace.setUri('extension-host://faults:///slow')

  // assert
  const rows = Locator('.TreeItem')
  const file = Locator('.TreeItem[aria-label="file.txt"]')
  await expect(file).toBeVisible()
  await expect(rows).toHaveCount(1)

  // act
  await Explorer.focusIndex(0)

  // assert
  await expect(file).toHaveId('TreeItemActive')
}
