import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-drag-collapsed-folder-into-nested-folder'

export const test: Test = async ({ expect, Explorer, FileSystem, Locator, Workspace }) => {
  // arrange
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.mkdir(`${tmpDir}/drafts`)
  await FileSystem.mkdir(`${tmpDir}/site/posts`)
  await FileSystem.setFiles([
    { content: '# idea', uri: `${tmpDir}/drafts/idea.md` },
    { content: 'export const example = 1', uri: `${tmpDir}/drafts/example.ts` },
    { content: '# first', uri: `${tmpDir}/site/posts/first.md` },
  ])
  await Workspace.setUri(tmpDir)
  await Explorer.focusIndex(1)
  await Explorer.clickCurrent()
  await Explorer.focusIndex(2)
  await Explorer.clickCurrent()
  const existingPost = Locator(`.TreeItem[title="${tmpDir}/site/posts/first.md"]`)
  await expect(existingPost).toBeVisible()

  // act
  await Explorer.handleDragOverIndex(2)
  await Explorer.handleDropIndex([], [`${tmpDir}/drafts`], 2)

  // assert
  const originalFolder = Locator(`.TreeItem[title="${tmpDir}/drafts"]`)
  const movedFolder = Locator(`.TreeItem[title="${tmpDir}/site/posts/drafts"]`)
  const dropTarget = Locator('.DropTarget')
  await expect(originalFolder).toBeHidden()
  await expect(movedFolder).toBeVisible()
  await expect(dropTarget).toHaveCount(0)
  await FileSystem.shouldHaveFile(`${tmpDir}/site/posts/drafts/idea.md`, '# idea')
  await FileSystem.shouldHaveFile(`${tmpDir}/site/posts/drafts/example.ts`, 'export const example = 1')
}
