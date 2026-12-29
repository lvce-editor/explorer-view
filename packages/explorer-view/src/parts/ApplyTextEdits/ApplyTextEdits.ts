export interface TextEdit {
  readonly deleted: number
  readonly inserted: string
  readonly offset: number
}

export const applyTextEdits = (text: string, edits: readonly TextEdit[]): string => {
  let result = ''
  let index = 0
  const sortedEdits = edits.toSorted((a, b) => a.offset - b.offset)
  for (const { deleted, inserted, offset } of sortedEdits) {
    if (offset < index || offset + deleted > text.length) {
      throw new RangeError('Text edits must not overlap and must be inside of the document')
    }
    result += text.slice(index, offset) + inserted
    index = offset + deleted
  }
  return result + text.slice(index)
}
