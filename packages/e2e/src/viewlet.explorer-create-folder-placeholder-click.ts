import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-create-folder-placeholder-click'

export const test: Test = async ({ expect, Explorer, FileSystem, Locator, Workspace }) => {
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.mkdir(`${tmpDir}/packages`)
  await FileSystem.mkdir(`${tmpDir}/packages/build`)
  await FileSystem.mkdir(`${tmpDir}/scripts`)
  await Workspace.setUri(tmpDir)

  await Explorer.focusIndex(0)
  await Explorer.newFolder()
  const rows = Locator('.Explorer .TreeItem')
  const input = Locator('.Explorer input')
  await expect(input).toBeVisible()
  await expect(rows).toHaveCount(4)

  // A click can reach the editing row before the input's blur command.
  await Explorer.handleClick(2)
  await expect(rows).toHaveCount(4)
  await expect(input).toBeVisible()
  await expect(rows.nth(1)).toHaveText('build')
  await expect(rows.nth(3)).toHaveText('scripts')

  // The target follows the placeholder in the list, so its index changes on cancellation.
  await Explorer.handleClick(3)
  await expect(input).toHaveCount(0)
  await expect(rows).toHaveCount(3)
  await expect(rows.nth(2)).toHaveText('scripts')
  await expect(rows.nth(2)).toHaveAttribute('aria-expanded', 'true')
}
