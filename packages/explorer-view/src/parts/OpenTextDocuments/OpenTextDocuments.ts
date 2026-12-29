import * as ApplicationRpc from '../ApplicationRpc/ApplicationRpc.ts'

export interface OpenTextDocument {
  readonly modified: boolean
  readonly text: string
  readonly uri: string
}

export const getOpenTextDocument = async (uri: string, applicationId?: string): Promise<OpenTextDocument | undefined> => {
  return ApplicationRpc.invoke(applicationId, 'GetActiveEditor.getOpenTextDocument', uri)
}

export const getOpenTextDocuments = async (applicationId?: string): Promise<readonly OpenTextDocument[]> => {
  const uris: readonly string[] = await ApplicationRpc.invoke(applicationId, 'GetActiveEditor.getOpenEditorUris')
  const documents = await Promise.all(Array.from(new Set(uris), (uri) => getOpenTextDocument(uri, applicationId)))
  return documents.filter((document) => document !== undefined)
}

/**
Replaces the text of an open editor, unless it changed in the meantime. An
editor with unsaved changes stays unsaved, other editors are saved.
*/
export const updateOpenTextDocument = async (document: OpenTextDocument, text: string, applicationId?: string): Promise<void> => {
  const { text: expectedText, uri } = document
  await ApplicationRpc.invoke(applicationId, 'GetActiveEditor.updateOpenTextDocument', uri, expectedText, text)
}
