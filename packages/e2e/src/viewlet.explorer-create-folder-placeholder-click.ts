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
  const buildRow = rows.nth(1)
  const scriptsRowBeforeCancel = rows.nth(3)
  await expect(buildRow).toHaveText('build')
  await expect(scriptsRowBeforeCancel).toHaveText('scripts')

  // The target follows the placeholder in the list, so its index changes on cancellation.
  await Explorer.handleClick(3)
  await expect(input).toHaveCount(0)
  await expect(rows).toHaveCount(3)
  const scriptsRow = rows.nth(2)
  await expect(scriptsRow).toHaveText('scripts')
  await expect(scriptsRow).toHaveAttribute('aria-expanded', 'true')
}
