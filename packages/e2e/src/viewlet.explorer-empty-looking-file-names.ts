import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-empty-looking-file-names'

const mongolianVowelSeparator = '\u{180E}'
const zeroWidthSpace = '\u{200B}'
const zeroWidthNonJoiner = '\u{200C}'
const nonBreakingSpace = '\u{00A0}'

const fileNames = [mongolianVowelSeparator, zeroWidthSpace, zeroWidthNonJoiner, ' ', nonBreakingSpace]

export const test: Test = async ({ expect, FileSystem, Locator, Workspace }) => {
  // arrange
  const tmpDir = await FileSystem.getTmpDir()

  for (const fileName of fileNames) {
    await FileSystem.writeFile(`${tmpDir}/${fileName}`, '')
  }

  // act
  await Workspace.setUri(tmpDir)

  // assert
  const treeItems = Locator('.TreeItem')
  await expect(treeItems).toHaveCount(fileNames.length)

  for (const [i, fileName] of fileNames.entries()) {
    const treeItem = treeItems.nth(i)
    const label = treeItem.locator('.Label')
    await expect(treeItem).toHaveAttribute('aria-label', fileName)
    await expect(treeItem).toHaveAttribute('title', `${tmpDir}/${fileName}`)
    await expect(label).toHaveText(fileName)
  }
}
