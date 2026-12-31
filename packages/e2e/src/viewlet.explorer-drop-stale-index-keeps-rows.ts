import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-drop-stale-index-keeps-rows'

export const test: Test = async ({ expect, Explorer, Extension, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  await Workspace.setUri(root)
  let error: unknown

  // act
  try {
    await Explorer.handleDropIndex([], [`${root}/d.txt`], 99)
  } catch (dropError) {
    error = dropError
  }

  // assert
  if (!String(error).includes('Drop target does not exist')) {
    throw new Error(`Expected drop to fail but got ${String(error)}`)
  }
  const rows = Locator('.TreeItem')
  await expect(rows).toHaveCount(5)

  // act
  await Explorer.handleDropIndex([], [`${root}/d.txt`], 1)

  // assert
  const moved = Locator('.TreeItem[aria-label="d.txt"]')
  await expect(moved).toHaveAttribute('aria-level', '2')
}
