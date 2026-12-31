import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-delete-file-error'

// Skip reason: This scenario requires the integrated explorer and workspace filesystem fixtures.
export const skip = 1

export const test: Test = async ({ Dialog, Explorer, Extension, FileSystem, Workspace }) => {
  // arrange
  let _message: string = ''
  await Dialog.mockConfirm((message: string) => {
    _message = message
    return true
  })
  const uri = import.meta.resolve('../fixtures/sample.file-system-provider-delete-file-error')
  await using _extension = await Extension.addWebExtension(uri)
  const prefix = 'extension-host://xyz://'
  await FileSystem.setFiles([
    { content: 'content 1', uri: `${prefix}/file1.txt` },
    { content: 'content 2', uri: `${prefix}/file2.txt` },
    { content: 'content 3', uri: `${prefix}/file3.txt` },
  ])
  await Workspace.setUri(prefix)
  await Explorer.focusFirst()

  // act
  await Explorer.removeDirent()

  // assert
  const expectedMessage = 'Error: Failed to execute file system provider: oops'
  if (_message !== expectedMessage) {
    throw new Error(`expected confirm message to be `)
  }
}
