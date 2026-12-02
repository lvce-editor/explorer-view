import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-toolbar-collapse-all-button'

export const test: Test = async ({ Command, Editor, expect, Explorer, FileSystem, KeyBoard, Locator, Workspace }) => {
  // arrange
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.mkdir(`${tmpDir}/folder/nested`)
  await FileSystem.setFiles([
    { content: 'content', uri: `${tmpDir}/folder/nested/file.txt` },
    { content: 'first\nsecond', uri: `${tmpDir}/root.txt` },
  ])
  await Workspace.setUri(tmpDir)

  await Explorer.expandRecursively()
  await Command.execute('Explorer.focus')
  await Explorer.focusLast()
  await KeyBoard.press('Enter')
  const editorInput = Locator('.EditorInput textarea')
  const editorCursor = Locator('.Editor .EditorCursor')
  await expect(editorInput).toBeFocused()
  await expect(editorCursor).toBeVisible()
  const [initialRow, initialColumn] = await Editor.getSelections()

  // act
  const collapseButton = Locator('button[name="CollapseAll"]')
  await Command.execute('TestFrameWork.performAction', collapseButton, 'click', { bubbles: true, button: 0, detail: 1 })
  const treeItems = Locator('.Explorer .TreeItem')
  await expect(treeItems).toHaveCount(2)
  await KeyBoard.press('ArrowDown')

  const [row, column] = await Editor.getSelections()
  if (row !== initialRow || column !== initialColumn) {
    throw new Error(`ArrowDown moved the editor cursor from ${initialRow}:${initialColumn} to ${row}:${column}`)
  }
  const explorerList = Locator('.Explorer .ListItems')
  const rootFile = Locator('.TreeItem[aria-label="root.txt"]')
  await expect(explorerList).toBeFocused()
  await expect(rootFile).toHaveId('TreeItemActive')
}
