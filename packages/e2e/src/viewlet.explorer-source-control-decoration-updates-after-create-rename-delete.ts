import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-source-control-decoration-updates-after-create-rename-delete'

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
    { content: '', uri: `${tmpDir}/tracked.txt` },
    { content: 'ignored.txt', uri: `${tmpDir}/.gitignore` },
  ])
  await Workspace.setUri(tmpDir)

  // act
  await Explorer.newFile()
  await Explorer.updateEditingValue('ignored.txt')
  await Explorer.acceptEdit()
  await FileSystem.rename(`${tmpDir}/ignored.txt`, `${tmpDir}/ignored-renamed.txt`)
  await FileSystem.remove(`${tmpDir}/tracked.txt`)
  await Explorer.refresh()

  // assert
  const deleted = Locator('.TreeItem[aria-label="tracked.txt"]')
  const renamed = Locator('.TreeItem[aria-label="ignored-renamed.txt"]')
  await expect(deleted).toBeHidden()
  await expect(renamed).toHaveClass('decoration-ignored')
}
