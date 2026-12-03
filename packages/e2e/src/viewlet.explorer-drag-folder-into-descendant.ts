import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-drag-folder-into-descendant'

// Skip reason: This scenario requires the integrated explorer and workspace filesystem fixtures.
export const skip = 1

export const test: Test = async ({ expect, Explorer, FileSystem, Locator, Workspace }) => {
  // arrange
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.mkdir(`${tmpDir}/folder/child`)
  await FileSystem.writeFile(`${tmpDir}/folder/child/file.txt`, '')
  await Workspace.setUri(tmpDir)
  await Explorer.expandRecursively()
  const folderHandle = await FileSystem.getDirectoryHandle(`${tmpDir}/folder`)

  // act
  await Explorer.handleDropIndex([folderHandle], [], 1)

  // assert
  const original = Locator(`.TreeItem[title="${tmpDir}/folder"]`)
  const nestedDuplicate = Locator(`.TreeItem[title="${tmpDir}/folder/child/folder"]`)
  await expect(original).toBeVisible()
  await expect(nestedDuplicate).toBeHidden()
}
