import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-provider-reveal-error-keeps-rows'

export const test: Test = async ({ expect, Explorer, Extension, FileSystem, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  const control = 'extension-host://faults:///.control'
  await Workspace.setUri(root)
  await FileSystem.readFile(`${control}/error-once/readDirWithFileTypes/workspace/b`)

  // act
  let error: unknown
  try {
    await Explorer.reveal(`${root}/b/b1.txt`)
  } catch (revealError) {
    error = revealError
  }

  // assert
  if (!String(error).includes('provider failed')) {
    throw new Error(`Expected reveal to fail but got ${String(error)}`)
  }
  const rows = Locator('.TreeItem')
  await expect(rows).toHaveCount(5)

  // act
  await Explorer.reveal(`${root}/b/b1.txt`)

  // assert
  const file = Locator('.TreeItem[aria-label="b1.txt"]')
  await expect(file).toHaveId('TreeItemActive')
}
