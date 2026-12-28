import { compileExcluded } from '../CompileExcluded/CompileExcluded.ts'

interface MatcherCache {
  matcher: ReturnType<typeof compileExcluded>
  source: readonly string[]
}

const cache: MatcherCache = {
  matcher: compileExcluded([]),
  source: [],
}

const isSameSource = (a: readonly string[], b: readonly string[]): boolean => {
  return a.length === b.length && a.every((item, index) => item === b[index])
}

// Compares by content rather than array identity, so an in-place change to the list can never reuse a stale matcher.
export const getCompiledExcluded = (excluded: readonly string[]): ReturnType<typeof compileExcluded> => {
  if (!isSameSource(excluded, cache.source)) {
    cache.source = [...excluded]
    cache.matcher = compileExcluded(cache.source)
  }
  return cache.matcher
}
