const indentRegex = /(?:^| )Indent-(\d+)(?: |$)/

export const getIndentFromClassName = (className: string): number => {
  const match = indentRegex.exec(className)
  return match ? Number.parseInt(match[1]) : 0
}
