import type { FileSystemProvider } from '@lvce-editor/api'

// Import at runtime so Firefox can load the API in the isolated extension worker.
const { activate: activateExtensionApi, registerFileSystemProvider } = await import('@lvce-editor/api')

/*
A file system provider that fails or hangs on request. Tests control it by reading

  extension-host://faults:///.control/<command>/<operation>/<path>

because reading a file does not refresh workspace views. The commands are

  error, missing, throw-string, hang, slow   apply to every following call, or with the suffix -once to the next call
  listing-<name>                       returns one of the malformed listings below
  release, reject                      settles the hanging calls, waits for a call when there is none yet
  expect-count-<n>                     fails when the operation was not called n times
  expect-content-<text>                fails when the file of readFile/<path> has other content
  reset                                removes all faults
*/

interface PendingCall {
  readonly key: string
  readonly reject: (error: Error) => void
  readonly resolve: () => void
}

interface Fault {
  readonly isOnce: boolean
  readonly key: string
  readonly mode: string
}

const controlPrefix = '/.control/'
const countPrefix = 'expect-count-'
const contentPrefix = 'expect-content-'
const directory = Symbol('directory')

// Opening a workspace restarts this worker, so every test starts with these entries and without pending calls.
const entries = new Map<string, string | typeof directory>([
  ['/hanging', directory],
  ['/hanging/file.txt', 'file'],
  ['/slow', directory],
  ['/slow/file.txt', 'file'],
  ['/unreadable', directory],
  ['/unreadable/file.txt', 'file'],
  ['/workspace', directory],
  ['/workspace/a', directory],
  ['/workspace/a/a1.txt', 'a1'],
  ['/workspace/a/a2.txt', 'a2'],
  ['/workspace/a/nested', directory],
  ['/workspace/a/nested/deep.txt', 'deep'],
  ['/workspace/b', directory],
  ['/workspace/b/b1.txt', 'b1'],
  ['/workspace/c', directory],
  ['/workspace/d.txt', 'd'],
  ['/workspace/e.txt', 'e'],
])

const malformedListings: Readonly<Record<string, unknown>> = {
  'listing-duplicates': [
    { name: 'same.txt', type: 7 },
    { name: 'same.txt', type: 7 },
  ],
  'listing-null': null,
  'listing-null-entries': [null, { name: 'valid.txt', type: 7 }, undefined],
  'listing-numeric-names': [
    { name: 1, type: 7 },
    { name: 'valid.txt', type: 7 },
  ],
  'listing-object': { name: 'file.txt', type: 7 },
  'listing-slash': [{ name: 'x/y.txt', type: 7 }],
  'listing-text': 'file.txt',
  'listing-unknown-type': [
    { name: 'unknown', type: 99 },
    { name: 'valid.txt', type: 7 },
  ],
  'listing-unnamed': [{ name: '', type: 7 }, { type: 7 }, { name: 'valid.txt', type: 7 }],
  'listing-untyped': [{ name: 'untyped' }, { name: 'valid.txt', type: 7 }],
}

const calls: string[] = []
let faults: readonly Fault[] = [
  { isOnce: false, key: 'readDirWithFileTypes/hanging', mode: 'hang' },
  { isOnce: false, key: 'readDirWithFileTypes/slow', mode: 'slow' },
  { isOnce: false, key: 'readDirWithFileTypes/unreadable', mode: 'error' },
]
let pendingCalls: readonly PendingCall[] = []
let pendingListeners: readonly (() => void)[] = []

const getPath = (uri: string): string => {
  return uri.replace('extension-host://', '').replace('faults://', '').replace(/\/+$/, '')
}

const waitForRelease = async (key: string): Promise<void> => {
  const { promise, reject, resolve } = Promise.withResolvers<void>()
  pendingCalls = [...pendingCalls, { key, reject, resolve }]
  for (const listener of pendingListeners) {
    listener()
  }
  await promise
}

const run = async <T>(operation: string, path: string, execute: () => T): Promise<T> => {
  const key = `${operation}${path}`
  calls.push(key)
  const fault = faults.find((fault) => fault.key === key)
  if (!fault) {
    return execute()
  }
  if (fault.isOnce) {
    faults = faults.filter((other) => other !== fault)
  }
  switch (fault.mode) {
    case 'error':
      throw new Error('provider failed')
    case 'hang':
      await waitForRelease(key)
      return execute()
    case 'missing':
      throw new Error(`ENOENT: ${path}`)
    case 'slow':
      // Longer than the explorer waits before it runs the next command.
      await new Promise((resolve) => {
        setTimeout(resolve, 1500)
      })
      return execute()
    case 'throw-string':
      // Extensions can throw values that are not errors.
      throw 'provider failed'
    default:
      return malformedListings[fault.mode] as T
  }
}

const waitForPendingCall = async (key: string): Promise<void> => {
  while (pendingCalls.every((call) => call.key !== key)) {
    const { promise, resolve } = Promise.withResolvers<void>()
    pendingListeners = [...pendingListeners, resolve]
    await promise
  }
}

const settle = async (key: string, callback: (call: PendingCall) => void): Promise<void> => {
  await waitForPendingCall(key)
  const matchingCalls = pendingCalls.filter((call) => call.key === key)
  pendingCalls = pendingCalls.filter((call) => call.key !== key)
  for (const call of matchingCalls) {
    callback(call)
  }
}

const expectEqual = (key: string, actual: string, expected: string): void => {
  if (actual !== expected) {
    throw new Error(`expected ${key} to be ${expected} but was ${actual}`)
  }
}

const control = async (command: string, key: string): Promise<void> => {
  if (command.startsWith(countPrefix)) {
    const count = calls.filter((call) => call === key).length
    expectEqual(key, String(count), command.slice(countPrefix.length))
    return
  }
  if (command.startsWith(contentPrefix)) {
    const content = entries.get(key.slice(key.indexOf('/')))
    expectEqual(key, String(content), command.slice(contentPrefix.length))
    return
  }
  switch (command) {
    case 'reject':
      await settle(key, (call) => call.reject(new Error('provider failed late')))
      break
    case 'release':
      await settle(key, (call) => call.resolve())
      break
    case 'reset':
      faults = []
      break
    default:
      // The latest fault for a call replaces the previous one.
      faults = [{ isOnce: command.endsWith('-once'), key, mode: command.replace(/-once$/, '') }, ...faults.filter((fault) => fault.key !== key)]
      break
  }
}

const assertExists = (path: string): void => {
  if (!entries.has(path)) {
    throw new Error(`ENOENT: ${path}`)
  }
}

const isSameOrDescendant = (path: string, parent: string): boolean => {
  return path === parent || path.startsWith(`${parent}/`)
}

const provider: FileSystemProvider = {
  id: 'faults',
  mkdir(uri) {
    const path = getPath(uri)
    return run('mkdir', path, () => {
      entries.set(path, directory)
    })
  },
  readDirWithFileTypes(uri) {
    const path = getPath(uri)
    return run('readDirWithFileTypes', path, () => {
      assertExists(path)
      return [...entries]
        .filter(([key]) => key.slice(0, key.lastIndexOf('/')) === path)
        .map(([key, value]) => ({ name: key.slice(key.lastIndexOf('/') + 1), type: value === directory ? 3 : 7 }))
    })
  },
  async readFile(uri) {
    const path = getPath(uri)
    if (path.startsWith(controlPrefix)) {
      const rest = path.slice(controlPrefix.length)
      const [command] = rest.split('/')
      await control(command, rest.slice(command.length + 1))
      return ''
    }
    assertExists(path)
    const content = entries.get(path)
    return typeof content === 'string' ? content : ''
  },
  remove(uri) {
    const path = getPath(uri)
    return run('remove', path, () => {
      assertExists(path)
      for (const key of [...entries.keys()]) {
        if (isSameOrDescendant(key, path)) {
          entries.delete(key)
        }
      }
    })
  },
  rename(oldUri, newUri) {
    const oldPath = getPath(oldUri)
    const newPath = getPath(newUri)
    return run('rename', oldPath, () => {
      assertExists(oldPath)
      for (const [key, value] of [...entries]) {
        if (isSameOrDescendant(key, oldPath)) {
          entries.delete(key)
          entries.set(`${newPath}${key.slice(oldPath.length)}`, value)
        }
      }
    })
  },
  stat(uri) {
    const path = getPath(uri)
    assertExists(path)
    return entries.get(path) === directory ? 3 : 7
  },
  writeFile(uri, content) {
    const path = getPath(uri)
    return run('writeFile', path, () => {
      entries.set(path, content)
    })
  },
}

await activateExtensionApi()
registerFileSystemProvider(provider)
