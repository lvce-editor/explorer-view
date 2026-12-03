import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-drop-two-folders-empty-workspace'

// Skip reason: The explorer interaction in this case still requires WebKit coverage.
export const skip = ['webkit']

export const test: Test = async ({ DragAndDrop, expect, Explorer, Locator, Workspace }) => {
  // arrange
  await Workspace.setUri('')
  const opfsRoot = await navigator.storage.getDirectory()
  try {
    const firstDirectoryHandle = await opfsRoot.getDirectoryHandle('first-dropped-workspace-folder', {
      create: true,
    })
    const firstNestedFileHandle = await firstDirectoryHandle.getFileHandle('first-inside.txt', {
      create: true,
    })
    const firstWritable = await firstNestedFileHandle.createWritable({ keepExistingData: false })
    try {
      await firstWritable.write('first')
    } finally {
      await firstWritable.close()
    }
    const secondDirectoryHandle = await opfsRoot.getDirectoryHandle('second-dropped-workspace-folder', {
      create: true,
    })
    const secondNestedFileHandle = await secondDirectoryHandle.getFileHandle('second-inside.txt', {
      create: true,
    })
    const secondWritable = await secondNestedFileHandle.createWritable({ keepExistingData: false })
    try {
      await secondWritable.write('second')
    } finally {
      await secondWritable.close()
    }
    const dropId = await DragAndDrop.createDropSession([
      { fileSystemHandle: firstDirectoryHandle, kind: 'file', type: '' },
      { fileSystemHandle: secondDirectoryHandle, kind: 'file', type: '' },
    ])
    const welcomeMessage = Locator('.Explorer .WelcomeMessage')
    const firstNestedFile = Locator('.TreeItem[aria-label="first-inside.txt"]')
    const secondNestedFile = Locator('.TreeItem[aria-label="second-inside.txt"]')

    // act
    await Explorer.handleDrop(5000, 5000, dropId)

    // assert
    await expect(welcomeMessage).toBeHidden()
    await expect(firstNestedFile).toBeVisible()
    await expect(secondNestedFile).toHaveCount(0)
  } finally {
    try {
      await opfsRoot.removeEntry('first-dropped-workspace-folder', { recursive: true })
    } finally {
      await opfsRoot.removeEntry('second-dropped-workspace-folder', { recursive: true })
    }
  }
}
