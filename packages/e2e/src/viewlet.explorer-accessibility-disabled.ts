import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-accessibility-disabled'

export const test: Test = async ({ expect, FileSystem, Locator, Settings, Workspace }) => {
  // arrange
  await Settings.update({
    'accessibility.enabled': false,
  })
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.setFiles([
    { content: '', uri: `${tmpDir}/a.txt` },
    { content: '', uri: `${tmpDir}/b.txt` },
  ])
  await Workspace.setUri(tmpDir)

  // assert
  // rows still render and keep their classes, but carry no aria or role attributes
  const first = Locator('.TreeItem[data-index="0"]')
  const second = Locator('.TreeItem[data-index="1"]')
  const list = Locator('.ListItems')
  await expect(first).toBeVisible()
  await expect(second).toBeVisible()
  await expect(first).toHaveAttribute('aria-label', null)
  await expect(first).toHaveAttribute('role', null)
  await expect(first).toHaveAttribute('aria-selected', null)
  await expect(second).toHaveAttribute('aria-label', null)
  await expect(second).toHaveAttribute('role', null)
  await expect(list).toHaveAttribute('role', null)
  await expect(list).toHaveAttribute('aria-label', null)
}
