import { getRegex, matchesGlob, normalizeGlob, normalizePath } from '../MatchesGlob/MatchesGlob.ts'

const wildcardRegex = /[*?]/
const lineTerminatorRegex = /[\n\r\u{2028}\u{2029}]/u

interface RegexEntry {
  readonly basenameOnly: boolean
  readonly regex: RegExp
}

// Normalizes every pattern once. Wildcard-free basename patterns and `**/name` patterns use Set lookups;
// all other patterns keep their precompiled regex. A candidate containing a line terminator falls back to
// matchesGlob, because `.` in the generated regex does not match those characters.
export const compileExcluded = (excluded: readonly string[]): { readonly matches: (candidate: string) => boolean } => {
  const basenames = new Set<string>()
  const suffixNames = new Set<string>()
  const regexEntries: RegexEntry[] = []
  for (const pattern of excluded) {
    const glob = normalizeGlob(pattern)
    if (!glob) {
      continue
    }
    if (!glob.includes('/')) {
      if (wildcardRegex.test(glob)) {
        regexEntries.push({ basenameOnly: true, regex: getRegex(glob) })
      } else {
        basenames.add(glob)
      }
    } else if (glob.startsWith('**/') && !glob.slice(3).includes('/') && !wildcardRegex.test(glob.slice(3))) {
      suffixNames.add(glob.slice(3))
    } else {
      regexEntries.push({ basenameOnly: false, regex: getRegex(glob) })
    }
  }
  const matches = (candidate: string): boolean => {
    const normalizedPath = normalizePath(candidate)
    if (lineTerminatorRegex.test(normalizedPath)) {
      return excluded.some((pattern) => matchesGlob(pattern, candidate))
    }
    const basename = normalizedPath.slice(normalizedPath.lastIndexOf('/') + 1)
    if (basenames.has(basename) || suffixNames.has(basename)) {
      return true
    }
    for (const entry of regexEntries) {
      if (entry.regex.test(entry.basenameOnly ? basename : normalizedPath)) {
        return true
      }
    }
    return false
  }
  return { matches }
}
