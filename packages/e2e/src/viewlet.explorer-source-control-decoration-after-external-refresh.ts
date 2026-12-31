import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-source-control-decoration-after-external-refresh'

// Skip reason: This scenario requires the integrated explorer and workspace filesystem fixtures.
export const skip = 1

export const test: Test = async ({ expect, Explorer, Extension, FileSystem, Locator, Settings, Workspace }) => {
  // arrange
  await Settings.update({
    'explorer.sourceControlDecorations': true,
  })
  const uri = import.meta.resolve('../fixtures/sample.source-control-decoration')
  await using _extension = await Extension.addWebExtension(uri)
  const tmpDir = 'extension-host://xyz://'
  await FileSystem.setFiles([
    { content: '', uri: `${tmpDir}/a` },
    { content: '', uri: `${tmpDir}/b` },
  ])
  await Workspace.setUri(tmpDir)
  const decorated = Locator('.TreeItem[aria-label="a"]')
  const plain = Locator('.TreeItem[aria-label="b"]')
  await expect(decorated).toHaveClass('decoration-ignored')
  await expect(plain).toBeVisible()

  // act
  await FileSystem.writeFile(`${tmpDir}/c`, '')
  await Explorer.refresh()

  // assert
  const newPlain = Locator('.TreeItem[aria-label="c"]')
  await expect(decorated).toHaveClass('decoration-ignored')
  await expect(newPlain).toBeVisible()
  await expect(plain).toBeVisible()
}
