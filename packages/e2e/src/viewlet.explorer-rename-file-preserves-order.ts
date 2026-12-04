import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-rename-file-preserves-order'

// Skip reason: The explorer interaction in this case still requires WebKit coverage.
export const skip = ['webkit']

export const test: Test = async ({ expect, Explorer, FileSystem, Locator, Workspace }) => {
  const assertOrder = async (expected: readonly string[]): Promise<void> => {
    const treeItems = Locator('.TreeItem')
    for (const [i, element] of expected.entries()) {
      const treeItem = treeItems.nth(i)
      await expect(treeItem).toHaveText(element)
    }
    await expect(treeItems).toHaveCount(expected.length)
  }

  // arrange
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.setFiles([
    { content: '', uri: `${tmpDir}/.nvmrc` },
    { content: '', uri: `${tmpDir}/LICENSE` },
    { content: '', uri: `${tmpDir}/README.md` },
    { content: '', uri: `${tmpDir}/eslint.config.js` },
    { content: '', uri: `${tmpDir}/package.json` },
  ])
  await Workspace.setUri(tmpDir)
  await Explorer.refresh()

  const initialOrder = ['.nvmrc', 'eslint.config.js', 'LICENSE', 'package.json', 'README.md']
  const renamedOrder = ['.nvmrc', 'eslint.config.js', 'LICENSE', 'package.json', 'readme2.md']
  await assertOrder(initialOrder)

  // act
  await Explorer.focusIndex(4)
  await Explorer.renameDirent()
  await Explorer.updateEditingValue('readme2.md')
  await Explorer.acceptEdit()

  // assert
  await assertOrder(renamedOrder)

  // act
  await Explorer.renameDirent()
  await Explorer.updateEditingValue('README.md')
  await Explorer.acceptEdit()

  // assert
  await assertOrder(initialOrder)
}
