import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-click-expanded-folder-collapses'

export const test: Test = async ({ expect, Explorer, FileSystem, Locator, SideBar, Workspace }) => {
  // arrange
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.mkdir(`${tmpDir}/folder`)
  await FileSystem.writeFile(`${tmpDir}/folder/child.txt`, 'content')
  await Workspace.setUri(tmpDir)
  await SideBar.open('Explorer')
  await Explorer.focusFirst()

  // act
  await Explorer.clickCurrent()

  // assert
  const folder = Locator('.Explorer .TreeItem[aria-label="folder"]')
  const child = Locator('.Explorer .TreeItem[aria-label="child.txt"]')
  await expect(folder).toHaveAttribute('aria-expanded', 'true')
  await expect(child).toBeVisible()

  // act
  await Explorer.clickCurrent()

  // assert
  await expect(folder).toHaveAttribute('aria-expanded', 'false')
  await expect(child).toBeHidden()
}
