import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-reveal-nested-scoped-package-collapsed'

export const test: Test = async ({ expect, Explorer, FileSystem, Locator, Workspace }) => {
  // arrange
  const tmpDir = await FileSystem.getTmpDir()
  const scopedFilePath = `${tmpDir}/node_modules/@types/node/path.d.ts`
  await FileSystem.mkdir(`${tmpDir}/node_modules`)
  await FileSystem.mkdir(`${tmpDir}/node_modules/@types`)
  await FileSystem.mkdir(`${tmpDir}/node_modules/@types/node`)
  await FileSystem.writeFile(scopedFilePath, 'declare module "node:path" {}')
  await Workspace.setUri(tmpDir)
  const folderNodeModules = Locator('.TreeItem[aria-label="node_modules"]')
  const folderTypes = Locator('.TreeItem[aria-label="@types"]')
  const folderNode = Locator('.TreeItem[aria-label="node"]')
  const dtsFile = Locator('.TreeItem[aria-label="path.d.ts"]')
  await expect(folderNodeModules).toHaveAttribute('aria-expanded', 'false')
  await expect(folderTypes).toBeHidden()
  await expect(dtsFile).toBeHidden()

  // act
  await Explorer.reveal(scopedFilePath)

  // assert
  await expect(dtsFile).toBeVisible()
  await expect(dtsFile).toHaveId('TreeItemActive')
  await Explorer.focusIndex(0)
  await expect(folderNodeModules).toHaveAttribute('aria-expanded', 'true')
  await Explorer.focusIndex(1)
  await expect(folderTypes).toHaveAttribute('aria-expanded', 'true')
  await Explorer.focusIndex(2)
  await expect(folderNode).toHaveAttribute('aria-expanded', 'true')
  await Explorer.focusIndex(3)
  await expect(dtsFile).toHaveId('TreeItemActive')
}
