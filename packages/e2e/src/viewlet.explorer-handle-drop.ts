import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-handle-drop'

// Skip reason: The explorer interaction in this case still requires WebKit coverage.
export const skip = ['webkit']

export const test: Test = async ({ DragAndDrop, expect, Explorer, FileSystem, Locator, Workspace }) => {
  // arrange
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.setFiles([
    { content: 'content 1', uri: `${tmpDir}/file1.txt` },
    { content: 'content 2', uri: `${tmpDir}/file2.txt` },
    { content: 'content 3', uri: `${tmpDir}/file3.txt` },
  ])
  await Workspace.setUri(tmpDir)
  const directory = await navigator.storage.getDirectory()
  try {
    const fileHandle = await directory.getFileHandle('dropped-file.txt', {
      create: true,
    })
    const file = await fileHandle.getFile()
    const dropId = await DragAndDrop.createDropSession([{ file, fileSystemHandle: fileHandle, kind: 'file', type: file.type }])

    // act
    await Explorer.handleDrop(0, 0, dropId)

    // assert
    const droppedFile = Locator('.TreeItem', { hasText: 'dropped-file.txt' })
    await expect(droppedFile).toBeVisible()
  } finally {
    await directory.removeEntry('dropped-file.txt')
  }
}
