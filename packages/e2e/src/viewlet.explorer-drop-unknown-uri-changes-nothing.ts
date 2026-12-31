import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-drop-unknown-uri-changes-nothing'

export const test: Test = async ({ DragAndDrop, expect, Explorer, Extension, Locator, Workspace }) => {
  // arrange
  await using _extension = await Extension.addWebExtension(import.meta.resolve('../fixtures/sample.file-system-provider-faults'))
  const root = 'extension-host://faults:///workspace'
  await Workspace.setUri(root)
  const dropId = await DragAndDrop.createDropSession([{ kind: 'string', type: 'text/uri-list', value: `${root}/missing.txt` }])
  await Explorer.handleDragOverIndex(0)

  // act
  await Explorer.handleDrop(0, 0, dropId)

  // assert
  const dropTarget = Locator('.DropTarget')
  await expect(dropTarget).toHaveCount(0)
  const files = ['d.txt', 'e.txt']
  for (const file of files) {
    const row = Locator(`.TreeItem[aria-label="${file}"]`)
    await expect(row).toBeVisible()
  }
}
