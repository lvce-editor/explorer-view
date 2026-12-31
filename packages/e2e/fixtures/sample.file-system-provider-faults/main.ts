import type { FileSystemProvider } from '@lvce-editor/api'

// Import at runtime so Firefox can load the API in the isolated extension worker.
const { activate: activateExtensionApi, registerFileSystemProvider } = await import('@lvce-editor/api')

type Operation = 'mkdir' | 'readDirWithFileTypes' | 'remove' | 'rename' | 'writeFile'

interface Fault {
  readonly message?: string
  readonly mode: 'error' | 'hang' | 'string' | 'value'
  readonly operation: Operation
  readonly path: string
  readonly times?: number
  readonly value?: unknown
}

interface PendingCall {
  readonly operation: Operation
  readonly path: string
  readonly reject: (error: Error) => void
  readonly resolve: () => void
}

// Reading a file below this path controls the provider. Reads never refresh workspace views.
const controlPrefix = '/.control/'
const directory = Symbol('directory')
// Opening a workspace restarts this worker, so every test starts with these entries and without pending calls.
const entries = new Map<string, string | typeof directory>([
  ['/hanging', directory],
  ['/hanging/file.txt', 'file'],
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
let faults: { readonly fault: Fault; remaining: number }[] = [
  { fault: { mode: 'hang', operation: 'readDirWithFileTypes', path: '/hanging' }, remaining: Infinity },
  { fault: { mode: 'error', operation: 'readDirWithFileTypes', path: '/unreadable' }, remaining: Infinity },
]
let pendingCalls: PendingCall[] = []
let calls: string[] = []

const getPath = (uri: string): string => {
  return uri.replace('extension-host://', '').replace('faults://', '').replace(/\/+$/, '')
}

const waitForRelease = async (operation: Operation, path: string): Promise<void> => {
  const { promise, reject, resolve } = Promise.withResolvers<void>()
  pendingCalls.push({ operation, path, reject, resolve })
  await promise
}

const run = async <T>(operation: Operation, path: string, execute: () => T): Promise<T> => {
  calls.push(`${operation} ${path}`)
  const match = faults.find(({ fault, remaining }) => remaining > 0 && fault.operation === operation && fault.path === path)
  if (!match) {
    return execute()
  }
  match.remaining--
  const { message = 'provider failed', mode, value } = match.fault
  switch (mode) {
    case 'error':
      throw new Error(message)
    case 'hang':
      await waitForRelease(operation, path)
      return execute()
    case 'string':
      throw message
    case 'value':
      return value as T
  }
}

const settle = (operation: string, path: string, callback: (call: PendingCall) => void): void => {
  const isMatch = (call: PendingCall): boolean => call.operation === operation && call.path === path
  const matching = pendingCalls.filter(isMatch)
  pendingCalls = pendingCalls.filter((call) => !isMatch(call))
  for (const call of matching) {
    callback(call)
  }
}

const control = (command: string, argument: any): unknown => {
  switch (command) {
    case 'calls':
      return calls
    case 'fault':
      faults.push({ fault: argument, remaining: argument.times ?? Infinity })
      return undefined
    case 'pending':
      return pendingCalls.map(({ operation, path }) => `${operation} ${path}`)
    case 'reject':
      return settle(argument.operation, argument.path, (call) => call.reject(new Error('provider failed late')))
    case 'release':
      return settle(argument.operation, argument.path, (call) => call.resolve())
    case 'reset':
      faults = []
      calls = []
      return undefined
    default:
      throw new Error(`unknown control command ${command}`)
  }
}

const assertExists = (path: string): void => {
  if (!entries.has(path)) {
    throw new Error(`ENOENT: ${path}`)
  }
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
  readFile(uri) {
    const path = getPath(uri)
    if (path.startsWith(controlPrefix)) {
      const [command, argument] = path.slice(controlPrefix.length).split('/')
      return JSON.stringify(control(command, argument && JSON.parse(decodeURIComponent(argument))) ?? null)
    }
    assertExists(path)
    const content = entries.get(path)
    return typeof content === 'string' ? content : ''
  },
  remove(uri) {
    const path = getPath(uri)
    return run('remove', path, () => {
      assertExists(path)
      for (const key of entries.keys()) {
        if (key === path || key.startsWith(`${path}/`)) {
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
      for (const [key, value] of entries) {
        if (key === oldPath || key.startsWith(`${oldPath}/`)) {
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
