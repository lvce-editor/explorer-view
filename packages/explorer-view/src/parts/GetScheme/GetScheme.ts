const RE_PROTOCOL = /^[a-z+]:\/\//

export const getScheme = (uri: string): string => {
  const match = RE_PROTOCOL.exec(uri)
  if (!match) {
    return ''
  }
  return match[0]
}
