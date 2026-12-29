import { VError } from '@lvce-editor/verror'
import type { FileRename } from '../FileRename/FileRename.ts'
import * as ApplyTextEdits from '../ApplyTextEdits/ApplyTextEdits.ts'
import * as ExtensionManagementWorker from '../ExtensionManagementWorker/ExtensionManagementWorker.ts'
import * as FileSystem from '../FileSystem/FileSystem.ts'
import * as OpenTextDocuments from '../OpenTextDocuments/OpenTextDocuments.ts'

interface FileRenameEdit {
  readonly edits: readonly ApplyTextEdits.TextEdit[]
  readonly uri: string
}

interface PreparedEdits {
  readonly edits: readonly FileRenameEdit[]
  // The documents the edits were computed for, by their uri after the rename.
  readonly textDocuments: ReadonlyMap<string, OpenTextDocuments.OpenTextDocument>
}

// A provider that does not respond must not block the rename forever.
const providerTimeout = 30_000

const emptyEdits: PreparedEdits = { edits: [], textDocuments: new Map() }

const getRenamedUri = (uri: string, files: readonly FileRename[]): string => {
  for (const { isFolder, newUri, oldUri } of files) {
    if (uri === oldUri || (isFolder && uri.startsWith(`${oldUri}/`))) {
      return newUri + uri.slice(oldUri.length)
    }
  }
  return uri
}

const executeProviders = async (
  files: readonly FileRename[],
  textDocuments: readonly OpenTextDocuments.OpenTextDocument[],
  applicationId?: string,
): Promise<readonly FileRenameEdit[]> => {
  const { promise: timeout, reject } = Promise.withResolvers<never>()
  const timer = setTimeout(() => reject(new Error(`No response after ${providerTimeout}ms`)), providerTimeout)
  try {
    return await Promise.race([
      ExtensionManagementWorker.invoke(
        applicationId,
        'Extensions.executeFileRenameProviders',
        files,
        textDocuments.map(({ text, uri }) => ({ text, uri })),
      ),
      timeout,
    ])
  } finally {
    clearTimeout(timer)
  }
}

const prepareEdits = async (files: readonly FileRename[], applicationId?: string): Promise<PreparedEdits> => {
  try {
    const textDocuments = await OpenTextDocuments.getOpenTextDocuments(applicationId)
    const edits = await executeProviders(files, textDocuments, applicationId)
    return {
      edits,
      textDocuments: new Map(textDocuments.map((document) => [getRenamedUri(document.uri, files), document])),
    }
  } catch (error) {
    console.warn(new VError(error, 'Failed to compute edits for renamed files'))
    return emptyEdits
  }
}

const applyEdit = async (
  { edits, uri }: FileRenameEdit,
  expected: OpenTextDocuments.OpenTextDocument | undefined,
  refresh: boolean,
  applicationId?: string,
): Promise<void> => {
  const document = await OpenTextDocuments.getOpenTextDocument(uri, applicationId)
  // Edits only fit the text they were computed for.
  if (document) {
    if (expected ? document.text !== expected.text : document.modified) {
      throw new Error(`${uri} was changed while files were renamed`)
    }
    await OpenTextDocuments.updateOpenTextDocument(document, ApplyTextEdits.applyTextEdits(document.text, edits), applicationId)
    return
  }
  const text = await FileSystem.readFile(uri, applicationId)
  if (expected && text !== expected.text) {
    throw new Error(`${uri} was changed while files were renamed`)
  }
  await FileSystem.updateFile(uri, ApplyTextEdits.applyTextEdits(text, edits), refresh, applicationId)
}

const applyEdits = async ({ edits, textDocuments }: PreparedEdits, applicationId?: string): Promise<void> => {
  for (const [index, edit] of edits.entries()) {
    try {
      // Refreshing the workspace views once is enough.
      await applyEdit(edit, textDocuments.get(edit.uri), index === edits.length - 1, applicationId)
    } catch (error) {
      console.error(new VError(error, `Failed to update ${edit.uri} after renaming files`))
    }
  }
}

/**
Renames files and applies the edits that extensions provide for the rename,
for example updated imports. Edits never prevent the rename itself. They
describe all files, so they are skipped when renaming one of them fails.
*/
export const renameWithEdits = async (files: readonly FileRename[], rename: () => Promise<void>, applicationId?: string): Promise<void> => {
  const preparedEdits = files.length === 0 ? emptyEdits : await prepareEdits(files, applicationId)
  await rename()
  await applyEdits(preparedEdits, applicationId)
}
