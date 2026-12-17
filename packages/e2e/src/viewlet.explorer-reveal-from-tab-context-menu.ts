import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-reveal-from-tab-context-menu'

// Skip reason: This scenario requires the integrated explorer context menu and command routing.
export const skip = 1

export const test: Test = async ({ Command, ContextMenu, expect, Explorer, FileSystem, Locator, Main, Workspace }) => {
  // arrange
  const tmpDir = await FileSystem.getTmpDir()
  const firstFile = `${tmpDir}/a.txt`
  const secondFile = `${tmpDir}/b.txt`
  await FileSystem.setFiles([
    { content: 'content 1', uri: firstFile },
    { content: 'content 2', uri: secondFile },
  ])
  await Workspace.setUri(tmpDir)

  const firstTreeItem = Locator('.TreeItem[aria-label="a.txt"]')
  const secondTreeItem = Locator('.TreeItem[aria-label="b.txt"]')
  await expect(firstTreeItem).toBeVisible()
  await expect(secondTreeItem).toBeVisible()

  await Explorer.focusIndex(0)
  await expect(firstTreeItem).toHaveId('TreeItemActive')

  await Main.openUri(secondFile)
  const tab = Locator('.MainTab[title$="b.txt"]')
  await expect(tab).toBeVisible()
  // eslint-disable-next-line e2e/prefer-typed-api -- pinned @lvce-editor/test-with-playwright does not type this fixture call
  await Command.execute('Layout.hideSideBar')
  await expect(secondTreeItem).toBeHidden()

  // act
  await Main.handleTabContextMenu(0, 0, 0)
  const closeMenuItem = Locator('.Menu .MenuItem').nth(0)
  await expect(closeMenuItem).toContainText('Close')
  await ContextMenu.selectItem('Reveal in Explorer')

  // assert
  await expect(secondTreeItem).toBeVisible()
  await expect(secondTreeItem).toHaveId('TreeItemActive')
}
