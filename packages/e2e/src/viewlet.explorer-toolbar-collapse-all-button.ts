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
  await expect(editorInput).toBeFocused()
  await expect(Locator('.Editor .EditorCursor')).toBeVisible()
  const [initialRow, initialColumn] = await Editor.getSelections()

  // act
  await Locator('button[name="CollapseAll"]').click()
  await expect(Locator('.Explorer .TreeItem')).toHaveCount(2)
  await KeyBoard.press('ArrowDown')

  const [row, column] = await Editor.getSelections()
  if (row !== initialRow || column !== initialColumn) {
    throw new Error(`ArrowDown moved the editor cursor from ${initialRow}:${initialColumn} to ${row}:${column}`)
  }
  await expect(Locator('.Explorer .ListItems')).toBeFocused()
  await expect(Locator('.TreeItem[aria-label="root.txt"]')).toHaveId('TreeItemActive')
}
