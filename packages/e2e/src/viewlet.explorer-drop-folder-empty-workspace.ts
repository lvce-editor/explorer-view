import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-drop-folder-empty-workspace'

// Skip reason: The explorer interaction in this case still requires WebKit coverage.
export const skip = ['webkit']

export const test: Test = async ({ DragAndDrop, expect, Explorer, Locator, Workspace }) => {
  // arrange
  await Workspace.setUri('')
  const opfsRoot = await navigator.storage.getDirectory()
  try {
    const directoryHandle = await opfsRoot.getDirectoryHandle('dropped-workspace-folder', {
      create: true,
    })
    const nestedFileHandle = await directoryHandle.getFileHandle('inside.txt', {
      create: true,
    })
    const writable = await nestedFileHandle.createWritable({ keepExistingData: false })
    try {
      await writable.write('hello world')
    } finally {
      await writable.close()
    }
    const dropId = await DragAndDrop.createDropSession([{ fileSystemHandle: directoryHandle, kind: 'file', type: '' }])
    const welcomeMessage = Locator('.Explorer .WelcomeMessage')

    // act
    await Explorer.handleDrop(5000, 5000, dropId)

    // assert
    await expect(welcomeMessage).toBeHidden()
    const nestedFile = Locator('.TreeItem[aria-label="inside.txt"]')
    await expect(nestedFile).toBeVisible()
  } finally {
    await opfsRoot.removeEntry('dropped-workspace-folder', { recursive: true })
  }
}
