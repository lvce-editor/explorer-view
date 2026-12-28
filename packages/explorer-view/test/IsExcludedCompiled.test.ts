import { expect, test } from '@jest/globals'
import { createChildExcludedCheck } from '../src/parts/CreateChildExcludedCheck/CreateChildExcludedCheck.ts'
import { isExcluded } from '../src/parts/IsExcluded/IsExcluded.ts'

// The functions below are the pre-change implementation, kept as an oracle for differential tests.
const dotSlashRegex = /^\.\//
const leadingSlashRegex = /^\//
const regexCharacterRegex = /[\\^$.*+?()[\]{}|]/
const trailingSlashRegex = /\/$/

const escapeRegexCharacter = (character: string): string => {
  return regexCharacterRegex.test(character) ? `\\${character}` : character
}

const globToRegexSource = (glob: string): string => {
  let source = ''
  for (let i = 0; i < glob.length; i++) {
    const character = glob[i]
    if (character === '*') {
      if (glob[i + 1] === '*') {
        i++
        if (glob[i + 1] === '/') {
          i++
          source += '(?:.*/)?'
        } else {
          source += '.*'
        }
      } else {
        source += '[^/]*'
      }
      continue
    }
    if (character === '?') {
      source += '[^/]'
      continue
    }
    source += escapeRegexCharacter(character)
  }
  return source
}

const legacyMatchesGlob = (glob: string, relativePath: string): boolean => {
  const normalizedGlob = glob.replaceAll('\\', '/').replace(dotSlashRegex, '').replace(leadingSlashRegex, '').replace(trailingSlashRegex, '')
  if (!normalizedGlob) {
    return false
  }
  const normalizedPath = relativePath.replaceAll('\\', '/').replace(dotSlashRegex, '').replace(leadingSlashRegex, '').replace(trailingSlashRegex, '')
  const candidate = normalizedGlob.includes('/') ? normalizedPath : normalizedPath.slice(normalizedPath.lastIndexOf('/') + 1)
  return new RegExp(`^${globToRegexSource(normalizedGlob)}$`).test(candidate)
}

const legacyGetRelativePath = (root: string, path: string): string => {
  const normalizedRoot = root.replaceAll('\\', '/').replace(trailingSlashRegex, '')
  const normalizedPath = path.replaceAll('\\', '/')
  if (normalizedPath === normalizedRoot) {
    return ''
  }
  if (normalizedPath.startsWith(`${normalizedRoot}/`)) {
    return normalizedPath.slice(normalizedRoot.length + 1)
  }
  return normalizedPath.replace(leadingSlashRegex, '')
}

const legacyIsExcluded = (root: string, path: string, excluded: readonly string[]): boolean => {
  const pathParts = legacyGetRelativePath(root, path).split('/')
  for (let i = 1; i <= pathParts.length; i++) {
    const candidate = pathParts.slice(0, i).join('/')
    if (excluded.some((pattern) => legacyMatchesGlob(pattern, candidate))) {
      return true
    }
  }
  return false
}

const createRandom = (seed: number) => {
  let state = seed
  return (count: number): number => {
    state = (state * 1_103_515_245 + 12_345) & 0x7f_ff_ff_ff
    return state % count
  }
}

type Random = (count: number) => number

const trailingSeparatorRegex = /[\\/]$/
const patternPrefixes = ['./', '/', '']

const randomPattern = (random: Random): string => {
  const length = 1 + random(3)
  let pattern = ''
  for (let t = 0; t < length; t++) {
    pattern += patternTokens[random(patternTokens.length)] + (t < length - 1 ? '/' : '')
  }
  return pattern
}

const randomPatternList = (random: Random, maxPatterns: number): string[] => {
  const patterns: string[] = []
  const count = random(maxPatterns + 1)
  for (let p = 0; p < count; p++) {
    patterns.push(patternPrefixes[random(patternPrefixes.length)] + randomPattern(random) + (random(6) === 0 ? '/' : ''))
  }
  return patterns
}

const patternTokens = ['a', 'b', 'ab', '.git', '*.js', '*', '**', '?', 'x?', '.', 'a.b', '(', '$', '+', '\n', '\\', '[', '-']
const nameTokens = ['a', 'b', '.git', 'x.js', 'a.b', 'new\nline', 'w\\x', 'file(1)', '$v', '.']
const roots = ['/workspace', 'C:\\workspace', '/', '/workspace/']

test.each([
  ['**/.git', '/workspace/.git', true],
  ['**/.git', '/workspace/packages/app/.git/config', true],
  ['**/.git', '/workspace/.github', false],
  ['**/.Git', '/workspace/.git', false],
  ['*.log', '/workspace/a.log/b.txt', true],
  ['*.log', '/workspace/a.txt', false],
  ['build/', '/workspace/build/out.js', true],
  ['./cache', '/workspace/cache', true],
  ['/cache', '/workspace/cache', true],
  ['src/generated', '/workspace/packages/src/generated', false],
  ['file(1).txt', '/workspace/file(1).txt', true],
  ['file(1).txt', '/workspace/fileX1.txt', false],
  ['**', '/workspace/any/thing', true],
  ['*', '/workspace', true],
  ['', '/workspace/anything', false],
  ['/', '/workspace/anything', false],
  ['**/name', '/workspace/a\nb/name', false],
  ['**/name', '/workspace/a/b/name', true],
])('isExcluded(%s) on %s', (pattern, path, expected) => {
  expect(isExcluded('/workspace', path, [pattern])).toBe(expected)
  expect(legacyIsExcluded('/workspace', path, [pattern])).toBe(expected)
})

test('isExcluded - reflects in-place changes to the excluded list', () => {
  const excluded = ['**/.git']
  expect(isExcluded('/workspace', '/workspace/.git', excluded)).toBe(true)
  excluded[0] = '**/.svn'
  expect(isExcluded('/workspace', '/workspace/.git', excluded)).toBe(false)
  expect(isExcluded('/workspace', '/workspace/.svn', excluded)).toBe(true)
})

test('isExcluded - matches the legacy algorithm on random patterns and paths', () => {
  const random = createRandom(42)
  for (let iteration = 0; iteration < 4000; iteration++) {
    const excluded = randomPatternList(random, 4)
    const root = roots[random(roots.length)]
    const separator = root.includes('\\') ? '\\' : '/'
    const segments = Array.from({ length: 1 + random(4) }, () => nameTokens[random(nameTokens.length)])
    const path = `${root.replace(trailingSeparatorRegex, '')}${separator}${segments.join(separator)}`
    expect(isExcluded(root, path, excluded)).toBe(legacyIsExcluded(root, path, excluded))
  }
})

test('createChildExcludedCheck - agrees with the legacy full check for every child', () => {
  const random = createRandom(7)
  for (let iteration = 0; iteration < 3000; iteration++) {
    const excluded = Array.from({ length: 1 + random(4) }, () => randomPattern(random))
    const root = roots[random(3)]
    const separator = root.includes('\\') ? '\\' : '/'
    const parentSegments = Array.from({ length: random(4) }, () => nameTokens[random(nameTokens.length)])
    const parentPath = [root.replace(trailingSeparatorRegex, ''), ...parentSegments].join(separator)
    const isChildExcluded = createChildExcludedCheck(root, parentPath, excluded)
    for (let c = 0; c < 4; c++) {
      const childPath = `${parentPath}${separator}${nameTokens[random(nameTokens.length)]}`
      expect(isChildExcluded(childPath)).toBe(legacyIsExcluded(root, childPath, excluded))
    }
  }
})

test('createChildExcludedCheck - checks names containing backslashes as separate segments', () => {
  const excluded = ['**/y']
  const isChildExcluded = createChildExcludedCheck('/workspace', '/workspace/a', excluded)
  expect(isChildExcluded('/workspace/a/x\\y')).toBe(true)
  expect(isChildExcluded('/workspace/a/x\\z')).toBe(false)
  expect(isChildExcluded('/workspace/a/x\\y')).toBe(legacyIsExcluded('/workspace', '/workspace/a/x\\y', excluded))
})

test('createChildExcludedCheck - a child of the root uses the full check on the root itself', () => {
  const isChildExcluded = createChildExcludedCheck('/workspace', '/workspace', ['*'])
  expect(isChildExcluded('/workspace/file.txt')).toBe(legacyIsExcluded('/workspace', '/workspace/file.txt', ['*']))
  expect(isChildExcluded('/workspace/file.txt')).toBe(true)
})
