import { afterEach, beforeEach, expect, jest, test } from '@jest/globals'
import { createMockRpc } from '@lvce-editor/rpc'
import { DialogWorker, IconThemeWorker, RendererWorker } from '@lvce-editor/rpc-registry'
import * as ConfirmPrompt from '../src/parts/ConfirmPrompt/ConfirmPrompt.ts'
import { createDefaultState } from '../src/parts/CreateDefaultState/CreateDefaultState.ts'
import * as DirentType from '../src/parts/DirentType/DirentType.ts'
import * as ExplorerStates from '../src/parts/ExplorerStates/ExplorerStates.ts'
import * as FocusId from '../src/parts/FocusId/FocusId.ts'
import * as GetVisibleExplorerItems from '../src/parts/GetVisibleExplorerItems/GetVisibleExplorerItems.ts'
import * as HandleClickFile from '../src/parts/HandleClickFile/HandleClickFile.ts'
import * as InputSource from '../src/parts/InputSource/InputSource.ts'
import * as Render2 from '../src/parts/Render2/Render2.ts'
import * as RendererProcess from '../src/parts/RendererProcess/RendererProcess.ts'

beforeEach(() => {
  ExplorerStates.clear()
})

afterEach(() => {
  jest.useRealTimers()
})

test('wrapListItemCommand recomputes visible items when focus changes', async () => {
  const uid = 9001
  const items = [
    {
      depth: 1,
      name: 'a.txt',
      selected: false,
      type: DirentType.File,
      uri: '/a.txt',
    },
    {
      depth: 1,
      name: 'b.txt',
      selected: false,
      type: DirentType.File,
      uri: '/b.txt',
    },
  ]
  const fileIconCache = {
    '/a.txt': '',
    '/b.txt': '',
  }
  const state = {
    ...createDefaultState(),
    fileIconCache,
    focusedIndex: 0,
    height: 100,
    icons: ['', ''],
    itemHeight: 20,
    items,
    maxLineY: 2,
    minLineY: 0,
    visibleExplorerItems: GetVisibleExplorerItems.getVisibleExplorerItems(items, 0, 2, 0, -1, '', ['', ''], false, [], '', [], [], []),
  }
  const wrapped = ExplorerStates.wrapListItemCommand(() => {
    return {
      ...state,
      focusedIndex: 1,
    }
  })

  ExplorerStates.set(uid, state, state)
  await wrapped(uid)

  const { newState } = ExplorerStates.get(uid)
  expect(newState.focusedIndex).toBe(1)
  expect(newState.visibleExplorerItems[0].id).toBeUndefined()
  expect(newState.visibleExplorerItems[1].id).toBe('TreeItemActive')
})

test('wrapListItemCommand runs concurrent commands in invocation order', async () => {
  const uid = 9002
  const state = createDefaultState()
  const firstCommandStarted = Promise.withResolvers<void>()
  const releaseFirstCommand = Promise.withResolvers<void>()
  const wrapped = ExplorerStates.wrapListItemCommand(async (currentState, value: string) => {
    if (value === 'first') {
      firstCommandStarted.resolve()
      await releaseFirstCommand.promise
    }
    return {
      ...currentState,
      editingValue: value,
    }
  })

  ExplorerStates.set(uid, state, state)
  const firstCommand = wrapped(uid, 'first')
  await firstCommandStarted.promise
  const secondCommand = wrapped(uid, 'second')
  releaseFirstCommand.resolve()
  await Promise.all([firstCommand, secondCommand])

  const { newState } = ExplorerStates.get(uid)
  expect(newState.editingValue).toBe('second')
})

test('wrapListItemCommand remains responsive while a file is opening', async () => {
  jest.useFakeTimers()
  const uid = 9006
  const editorOpeningStarted = Promise.withResolvers<void>()
  const editorOpened = Promise.withResolvers<void>()
  using _mockRpc = RendererWorker.registerMockRpc({
    async 'Main.openInput'() {
      editorOpeningStarted.resolve()
      await editorOpened.promise
    },
  })
  const state = {
    ...createDefaultState(),
    items: [{ depth: 0, name: 'test.ts', selected: false, type: DirentType.File, uri: '/test.ts' }],
  }
  const wrapped = ExplorerStates.wrapListItemCommand(async (currentState, action: string) => {
    if (action === 'open') {
      return HandleClickFile.handleClickFile(currentState, currentState.items[0], 0)
    }
    return {
      ...currentState,
      editingValue: 'expanded',
    }
  })

  ExplorerStates.set(uid, state, state)
  let openCommandCompleted = false
  const openCommand = wrapped(uid, 'open')
  const trackOpenCommand = async (): Promise<void> => {
    await openCommand
    openCommandCompleted = true
  }
  const trackedOpenCommand = trackOpenCommand()
  await editorOpeningStarted.promise
  const nextCommand = wrapped(uid, 'expand')
  const waitForNextCommand = async (): Promise<string> => {
    await nextCommand
    return 'completed'
  }
  const nextCommandOutcome = Promise.race([
    waitForNextCommand(),
    new Promise<string>((resolve) => {
      setTimeout(resolve, 100, 'blocked')
    }),
  ])
  await jest.advanceTimersByTimeAsync(100)
  const nextCommandResult = await nextCommandOutcome
  expect(openCommandCompleted).toBe(false)
  editorOpened.resolve()
  await Promise.all([trackedOpenCommand, nextCommand])

  expect(nextCommandResult).toBe('completed')
  expect(openCommandCompleted).toBe(true)
  expect(ExplorerStates.get(uid).newState.editingValue).toBe('expanded')
})

test('wrapListItemCommand continues after a command fails', async () => {
  const uid = 9003
  const state = createDefaultState()
  const wrapped = ExplorerStates.wrapListItemCommand((currentState, value: string) => {
    if (value === 'fail') {
      throw new Error('Failed command')
    }
    return {
      ...currentState,
      editingValue: value,
    }
  })

  ExplorerStates.set(uid, state, state)
  await expect(wrapped(uid, 'fail')).rejects.toThrow(new Error('Failed command'))
  await wrapped(uid, 'next')

  const { newState } = ExplorerStates.get(uid)
  expect(newState.editingValue).toBe('next')
})

test('wrapListItemCommand preserves user input when a pending render commits', async () => {
  RendererProcess.set(
    createMockRpc({
      commandMap: {
        'Viewlet.commitPending': () => {},
        'Viewlet.queueCommands': () => 1,
      },
    }),
  )
  const uid = 9005
  const state = {
    ...createDefaultState(),
    editingIndex: 0,
    editingSessionId: 1,
    editingValue: 'old.txt',
    focus: FocusId.Input,
    inputSource: InputSource.Script,
  }
  const wrapped = ExplorerStates.wrapListItemCommand((currentState) => {
    return {
      ...currentState,
      editingValue: 'new.txt',
      inputSource: InputSource.User,
    }
  })

  ExplorerStates.set(uid, state, state)
  await wrapped(uid)
  await Render2.render2(uid, [])

  const { newState } = ExplorerStates.get(uid)
  expect(newState.editingValue).toBe('new.txt')
})

test('wrapListItemCommand schedules drag state changes for rendering', async () => {
  const uid = 9011
  const state = createDefaultState()
  const wrapped = ExplorerStates.wrapListItemCommand((currentState) => {
    return {
      ...currentState,
      isPointerDown: true,
      pointerDownIndex: 2,
    }
  })

  ExplorerStates.set(uid, state, state)
  await wrapped(uid)

  const { scheduledState } = ExplorerStates.get(uid)
  expect(scheduledState.isPointerDown).toBe(true)
  expect(scheduledState.pointerDownIndex).toBe(2)
})

test('wrapListItemCommand schedules repeated focus requests for rendering', async () => {
  const uid = 9012
  const state = {
    ...createDefaultState(),
    focus: FocusId.List,
    focused: true,
  }
  const wrapped = ExplorerStates.wrapListItemCommand((currentState) => {
    return {
      ...currentState,
      version: currentState.version + 1,
    }
  })

  ExplorerStates.set(uid, state, state)
  await wrapped(uid)

  const { scheduledState } = ExplorerStates.get(uid)
  expect(scheduledState.version).toBe(2)
})

test('wrapListItemCommand schedules explorer blur for rendering', async () => {
  const uid = 9013
  const state = {
    ...createDefaultState(),
    focus: FocusId.List,
    focused: true,
  }
  const wrapped = ExplorerStates.wrapListItemCommand((currentState) => {
    return {
      ...currentState,
      focused: false,
    }
  })

  ExplorerStates.set(uid, state, state)
  await wrapped(uid)

  const { scheduledState } = ExplorerStates.get(uid)
  expect(scheduledState.focused).toBe(false)
})

test('wrapListItemCommandImmediate allows a callback while a queued command is running', async () => {
  const uid = 9004
  const state = createDefaultState()
  const immediate = ExplorerStates.wrapListItemCommandImmediate((currentState) => {
    return {
      ...currentState,
      editingValue: 'callback',
    }
  })
  const queued = ExplorerStates.wrapListItemCommand(async (currentState) => {
    await immediate(uid)
    return {
      ...currentState,
      editingValue: 'queued',
    }
  })

  ExplorerStates.set(uid, state, state)
  await queued(uid)

  const { newState } = ExplorerStates.get(uid)
  expect(newState.editingValue).toBe('queued')
})

test('wrapListItemCommandImmediate keeps the opened folder when a refresh of the previous folder finishes later', async () => {
  const uid = 9101
  const newItems = [{ depth: 1, name: 'new.txt', selected: false, type: DirentType.File, uri: '/new/new.txt' }]
  const oldItems = [{ depth: 1, name: 'old.txt', selected: false, type: DirentType.File, uri: '/old/old.txt' }]
  const refreshRead = Promise.withResolvers<void>()
  const state = {
    ...createDefaultState(),
    fileIconCache: { '/new/new.txt': 'icon', '/old/old.txt': 'icon' },
    height: 100,
    itemHeight: 20,
    root: '/old',
  }
  const refresh = ExplorerStates.wrapListItemCommandImmediate(async (currentState) => {
    await refreshRead.promise
    return { ...currentState, items: oldItems }
  })
  const changeWorkspace = ExplorerStates.wrapListItemCommandImmediate((currentState) => ({ ...currentState, items: newItems, root: '/new' }))

  ExplorerStates.set(uid, state, state)
  const refreshing = refresh(uid)
  await changeWorkspace(uid)
  refreshRead.resolve()
  await refreshing

  const { newState } = ExplorerStates.get(uid)
  expect(newState.root).toBe('/new')
  expect(newState.items).toBe(newItems)
  expect(newState.visibleExplorerItems).toHaveLength(1)
  expect(newState.visibleExplorerItems[0].name).toBe('new.txt')
})

test('wrapListItemCommandImmediate keeps the opened folder when icons of the previous folder arrive later', async () => {
  const uid = 9102
  const newItems = [{ depth: 1, name: 'new.txt', selected: false, type: DirentType.File, uri: '/new/new.txt' }]
  const oldItems = [{ depth: 1, name: 'old.txt', selected: false, type: DirentType.File, uri: '/old/old.txt' }]
  const iconsRequested = Promise.withResolvers<void>()
  const icons = Promise.withResolvers<readonly string[]>()
  using _mockRpc = IconThemeWorker.registerMockRpc({
    'IconTheme.getIcons'() {
      iconsRequested.resolve()
      return icons.promise
    },
  })
  const state = {
    ...createDefaultState(),
    fileIconCache: { '/new/new.txt': 'icon' },
    height: 100,
    itemHeight: 20,
    root: '/old',
  }
  const refresh = ExplorerStates.wrapListItemCommandImmediate((currentState) => ({ ...currentState, items: oldItems }))
  const changeWorkspace = ExplorerStates.wrapListItemCommandImmediate((currentState) => ({ ...currentState, items: newItems, root: '/new' }))

  ExplorerStates.set(uid, state, state)
  const refreshing = refresh(uid)
  await iconsRequested.promise
  await changeWorkspace(uid)
  icons.resolve(['old-icon'])
  await refreshing

  const { newState } = ExplorerStates.get(uid)
  expect(newState.root).toBe('/new')
  expect(newState.items).toBe(newItems)
  expect(newState.visibleExplorerItems[0].name).toBe('new.txt')
})

test('wrapListItemCommand renders items before gitignore decoration reads finish', async () => {
  jest.useFakeTimers()
  const uid = 9007
  const gitIgnoreRead = Promise.withResolvers<string>()
  const updateDecorations = ExplorerStates.wrapListItemCommand(ExplorerStates.updateGitIgnoredUris)
  using _mockRpc = RendererWorker.registerMockRpc({
    'FileSystem.readDirWithFileTypes'() {
      return [{ name: '.gitignore', type: DirentType.File }]
    },
    'FileSystem.readFile'() {
      return gitIgnoreRead.promise
    },
    async 'Viewlet.executeViewletCommand'(_viewletId: number, _command: string, generation: number, ignoredUris: readonly string[]) {
      await updateDecorations(uid, generation, ignoredUris)
    },
  })
  const item = { depth: 1, name: 'debug.log', selected: false, type: DirentType.File, uri: '/workspace/debug.log' }
  const state = {
    ...createDefaultState(),
    fileIconCache: { [item.uri]: '' },
    gitIgnoreDecorations: true,
    root: '/workspace',
    uid,
  }
  const wrapped = ExplorerStates.wrapListItemCommand((currentState) => ({
    ...currentState,
    items: [item],
  }))

  ExplorerStates.set(uid, state, state)
  await wrapped(uid)

  expect(ExplorerStates.get(uid).newState.items).toStrictEqual([item])
  expect(ExplorerStates.get(uid).newState.sourceControlIgnoredUris).toStrictEqual([])
  gitIgnoreRead.resolve('*.log')
  await jest.advanceTimersByTimeAsync(150)
  expect(ExplorerStates.get(uid).newState.sourceControlIgnoredUris).toStrictEqual(['/workspace/debug.log'])
})

test('wrapListItemCommand restores cached ignored styling immediately after reopening a folder', async () => {
  const uid = 9015
  const updateDecorations = ExplorerStates.wrapListItemCommand(ExplorerStates.updateGitIgnoredUris)
  const decorationsUpdated = Promise.withResolvers<void>()
  using _mockRpc = RendererWorker.registerMockRpc({
    'FileSystem.readDirWithFileTypes'() {
      return [{ name: '.gitignore', type: DirentType.File }]
    },
    'FileSystem.readFile'() {
      return 'node_modules'
    },
    async 'Viewlet.executeViewletCommand'(_viewletId: number, _command: string, generation: number, ignoredUris: readonly string[]) {
      await updateDecorations(uid, generation, ignoredUris)
      decorationsUpdated.resolve()
    },
  })
  const item = { depth: 2, name: 'node_modules', selected: false, type: DirentType.Directory, uri: '/workspace/packages/node_modules' }
  const state = {
    ...createDefaultState(),
    fileIconCache: { [item.uri]: '' },
    gitIgnoreDecorations: true,
    root: '/workspace',
    uid,
  }
  const updateItems = ExplorerStates.wrapListItemCommand((currentState, items: typeof state.items) => ({
    ...currentState,
    items,
  }))

  ExplorerStates.set(uid, state, state)
  await updateItems(uid, [item])
  await decorationsUpdated.promise
  await updateItems(uid, [])
  await updateItems(uid, [item])

  const { newState } = ExplorerStates.get(uid)
  expect(newState.gitIgnoreCache[item.uri]).toBe(true)
  expect(newState.visibleExplorerItems[0].isIgnored).toBe(true)
  ExplorerStates.clear()
})

test('updateGitIgnoredUris refreshes cached styling when a decoration is removed', async () => {
  const uid = 9016
  const item = { depth: 1, name: 'node_modules', selected: false, type: DirentType.Directory, uri: '/workspace/node_modules' }
  const state = {
    ...createDefaultState(),
    fileIconCache: { [item.uri]: '' },
    gitIgnoreCache: { [item.uri]: true },
    gitIgnoreDecorations: true,
    items: [item],
    root: '/workspace',
    sourceControlIgnoredUris: [item.uri],
    uid,
  }
  const { gitIgnoreGeneration } = state
  const updateDecorations = ExplorerStates.wrapListItemCommand(ExplorerStates.updateGitIgnoredUris)

  ExplorerStates.set(uid, state, state)
  await updateDecorations(uid, gitIgnoreGeneration, [])

  const { newState } = ExplorerStates.get(uid)
  expect(newState.gitIgnoreCache[item.uri]).toBe(false)
  expect(newState.visibleExplorerItems[0].isIgnored).toBe(false)
})

test('wrapListItemCommand keeps fresh ignored results when the workspace root changes', async () => {
  const uid = 9017
  const item = { depth: 1, name: 'node_modules', selected: false, type: DirentType.Directory, uri: '/new-workspace/node_modules' }
  const state = {
    ...createDefaultState(),
    fileIconCache: { [item.uri]: '' },
    gitIgnoreCache: { '/old-workspace/node_modules': true },
    gitIgnoreDecorations: true,
    root: '/old-workspace',
    sourceControlIgnoredUris: ['/old-workspace/node_modules'],
    uid,
  }
  const loadWorkspace = ExplorerStates.wrapListItemCommand((currentState) => ({
    ...currentState,
    items: [item],
    root: '/new-workspace',
    sourceControlIgnoredUris: [item.uri],
  }))

  ExplorerStates.set(uid, state, state)
  await loadWorkspace(uid)

  const { newState } = ExplorerStates.get(uid)
  expect(newState.gitIgnoreCache).toStrictEqual({ [item.uri]: true })
  expect(newState.sourceControlIgnoredUris).toStrictEqual([item.uri])
  expect(newState.visibleExplorerItems[0].isIgnored).toBe(true)
})

test('wrapListItemCommand waits for interaction idle before applying gitignore decorations', async () => {
  jest.useFakeTimers()
  const uid = 9010
  const updateDecorations = ExplorerStates.wrapListItemCommand(ExplorerStates.updateGitIgnoredUris)
  using _mockRpc = RendererWorker.registerMockRpc({
    'FileSystem.readDirWithFileTypes'() {
      return [{ name: '.gitignore', type: DirentType.File }]
    },
    'FileSystem.readFile'() {
      return '*.log'
    },
    async 'Viewlet.executeViewletCommand'(_viewletId: number, _command: string, generation: number, ignoredUris: readonly string[]) {
      await updateDecorations(uid, generation, ignoredUris)
    },
  })
  const item = { depth: 1, name: 'debug.log', selected: false, type: DirentType.File, uri: '/workspace/debug.log' }
  const state = {
    ...createDefaultState(),
    fileIconCache: { [item.uri]: '' },
    gitIgnoreDecorations: true,
    root: '/workspace',
    uid,
  }
  const readItems = ExplorerStates.wrapListItemCommand((currentState) => ({
    ...currentState,
    items: [item],
  }))
  const interact = ExplorerStates.wrapListItemCommand((currentState) => ({
    ...currentState,
    focusedIndex: 0,
  }))

  ExplorerStates.set(uid, state, state)
  await readItems(uid)
  await jest.advanceTimersByTimeAsync(70)
  await interact(uid)
  await jest.advanceTimersByTimeAsync(50)

  expect(ExplorerStates.get(uid).newState.sourceControlIgnoredUris).toStrictEqual([])
  await jest.advanceTimersByTimeAsync(75)
  expect(ExplorerStates.get(uid).newState.sourceControlIgnoredUris).toStrictEqual(['/workspace/debug.log'])
})

test('wrapListItemCommand does not schedule decoration rendering when gitignore decorations are disabled', async () => {
  jest.useFakeTimers()
  const uid = 9009
  let renderCount = 0
  using _mockRpc = RendererWorker.registerMockRpc({
    'Viewlet.executeViewletCommand'() {
      renderCount++
    },
  })
  const state = {
    ...createDefaultState(),
    fileIconCache: { '/file.txt': '' },
  }
  const wrapped = ExplorerStates.wrapListItemCommand((currentState) => ({
    ...currentState,
    items: [{ depth: 0, name: 'file.txt', selected: false, type: DirentType.File, uri: '/file.txt' }],
  }))

  ExplorerStates.set(uid, state, state)
  await wrapped(uid)
  await jest.advanceTimersByTimeAsync(0)

  expect(renderCount).toBe(0)
})

test('wrapListItemCommand discards stale gitignore decoration results', async () => {
  jest.useFakeTimers()
  const uid = 9008
  const firstRead = Promise.withResolvers<string>()
  const secondRead = Promise.withResolvers<string>()
  let readCount = 0
  const updateDecorations = ExplorerStates.wrapListItemCommand(ExplorerStates.updateGitIgnoredUris)
  using _mockRpc = RendererWorker.registerMockRpc({
    'FileSystem.readDirWithFileTypes'() {
      return [{ name: '.gitignore', type: DirentType.File }]
    },
    'FileSystem.readFile'() {
      readCount++
      if (readCount === 1) {
        return firstRead.promise
      }
      return secondRead.promise
    },
    async 'Viewlet.executeViewletCommand'(_viewletId: number, _command: string, generation: number, ignoredUris: readonly string[]) {
      await updateDecorations(uid, generation, ignoredUris)
    },
  })
  const firstItem = { depth: 1, name: 'first.log', selected: false, type: DirentType.File, uri: '/workspace/first.log' }
  const secondItem = { depth: 1, name: 'second.tmp', selected: false, type: DirentType.File, uri: '/workspace/second.tmp' }
  const state = {
    ...createDefaultState(),
    fileIconCache: { [firstItem.uri]: '', [secondItem.uri]: '' },
    gitIgnoreDecorations: true,
    root: '/workspace',
    uid,
  }
  const wrapped = ExplorerStates.wrapListItemCommand((currentState, item: typeof firstItem) => ({
    ...currentState,
    items: [item],
  }))

  ExplorerStates.set(uid, state, state)
  await wrapped(uid, firstItem)
  await wrapped(uid, secondItem)
  await jest.advanceTimersByTimeAsync(0)
  secondRead.resolve('*.tmp')
  await jest.advanceTimersByTimeAsync(150)
  firstRead.resolve('*.log')
  await jest.advanceTimersByTimeAsync(150)

  expect(ExplorerStates.get(uid).newState.items).toStrictEqual([secondItem])
  expect(ExplorerStates.get(uid).newState.sourceControlIgnoredUris).toStrictEqual(['/workspace/second.tmp'])
})

test('clear cancels pending gitignore decoration updates', async () => {
  jest.useFakeTimers()
  const uid = 9014
  let renderCount = 0
  using _mockRpc = RendererWorker.registerMockRpc({
    'FileSystem.readDirWithFileTypes'() {
      return [{ name: '.gitignore', type: DirentType.File }]
    },
    'FileSystem.readFile'() {
      return '*.log'
    },
    'Viewlet.executeViewletCommand'() {
      renderCount++
    },
  })
  const item = { depth: 1, name: 'debug.log', selected: false, type: DirentType.File, uri: '/workspace/debug.log' }
  const state = {
    ...createDefaultState(),
    fileIconCache: { [item.uri]: '' },
    gitIgnoreDecorations: true,
    root: '/workspace',
    uid,
  }
  const readItems = ExplorerStates.wrapListItemCommand((currentState) => ({
    ...currentState,
    items: [item],
  }))

  ExplorerStates.set(uid, state, state)
  await readItems(uid)
  await jest.advanceTimersByTimeAsync(0)
  ExplorerStates.clear()
  await jest.advanceTimersByTimeAsync(150)

  expect(renderCount).toBe(0)
})

test('gitignore changes recompute unchanged items and reject a late read from older rules', async () => {
  jest.useFakeTimers()
  const { handleGitIgnoreChange } = await import('../src/parts/HandleGitIgnoreChange/HandleGitIgnoreChange.ts')
  const uid = 9020
  const reads = [Promise.withResolvers<string>(), Promise.withResolvers<string>()]
  let count = 0
  const update = ExplorerStates.wrapListItemCommand(ExplorerStates.updateGitIgnoredUris)
  using _mockRpc = RendererWorker.registerMockRpc({
    'FileSystem.readDirWithFileTypes'() {
      return [{ name: '.gitignore', type: DirentType.File }]
    },
    'FileSystem.readFile'() {
      return reads[count++].promise
    },
    async 'Viewlet.executeViewletCommand'(_uid: number, _command: string, generation: number, uris: readonly string[]) {
      await update(uid, generation, uris)
    },
  })
  const item = { depth: 1, name: 'debug.log', selected: false, type: DirentType.File, uri: '/workspace/debug.log' }
  const state = {
    ...createDefaultState(),
    editingIndex: 0,
    editingValue: 'draft.log',
    fileIconCache: { [item.uri]: '' },
    gitIgnoreDecorations: true,
    items: [item],
    root: '/workspace',
    uid,
  }
  const { items, root } = state
  ExplorerStates.set(uid, state, state)
  const changed = ExplorerStates.wrapListItemCommand(handleGitIgnoreChange)
  await changed(uid, root)
  await jest.advanceTimersByTimeAsync(0)
  await changed(uid, root)
  await jest.advanceTimersByTimeAsync(0)
  reads[1].resolve('*.log')
  // Let the newer result schedule its application, then finish the stale read before that timer runs.
  await jest.advanceTimersByTimeAsync(10)
  reads[0].resolve('')
  await jest.advanceTimersByTimeAsync(150)
  const next = ExplorerStates.get(uid).newState
  expect(next.sourceControlIgnoredUris).toStrictEqual([item.uri])
  expect(next.items).toBe(items)
  expect(next.editingIndex).toBe(0)
  expect(next.editingValue).toBe('draft.log')
  expect(handleGitIgnoreChange(next, '/old-workspace')).toBe(next)
  const disabled = { ...next, gitIgnoreDecorations: false }
  expect(handleGitIgnoreChange(disabled, root)).toBe(disabled)
})

const createFolderState = (): ReturnType<typeof createDefaultState> => ({
  ...createDefaultState(),
  fileIconCache: { '/a': '', '/b.txt': '', '/c.txt': '' },
  items: [
    { depth: 1, name: 'a', selected: false, type: DirentType.Directory, uri: '/a' },
    { depth: 1, name: 'b.txt', selected: false, type: DirentType.File, uri: '/b.txt' },
  ],
})

test('wrapListItemCommand continues without a command that does not finish', async () => {
  jest.useFakeTimers()
  const uid = 9101
  const state = createFolderState()
  ExplorerStates.set(uid, state, state)
  const hanging = ExplorerStates.wrapListItemCommand(async () => Promise.withResolvers<typeof state>().promise)
  const focus = ExplorerStates.wrapListItemCommand((state, focusedIndex: number) => ({ ...state, focusedIndex }))

  void hanging(uid)
  const first = focus(uid, 1)
  const second = focus(uid, 0)
  await jest.advanceTimersByTimeAsync(999)
  expect(ExplorerStates.get(uid).newState).toBe(state)
  await jest.advanceTimersByTimeAsync(1)
  await Promise.all([first, second])

  // Only the first command has waited.
  expect(ExplorerStates.get(uid).newState.focusedIndex).toBe(0)
})

test('wrapListItemCommand does not undo later commands when a slow command finishes', async () => {
  jest.useFakeTimers()
  const uid = 9102
  const state = createFolderState()
  ExplorerStates.set(uid, state, state)
  const { promise, resolve } = Promise.withResolvers<void>()
  const slow = ExplorerStates.wrapListItemCommand(async (startState) => {
    await promise
    return { ...startState, cutItems: ['/a'], focusedIndex: 0 }
  })
  const focus = ExplorerStates.wrapListItemCommand((state, focusedIndex: number) => ({ ...state, focusedIndex }))

  const slowResult = slow(uid)
  const focused = focus(uid, 1)
  await jest.advanceTimersByTimeAsync(1000)
  await focused
  resolve()
  await slowResult

  expect(ExplorerStates.get(uid).newState).toMatchObject({ cutItems: ['/a'], focusedIndex: 1 })
})

test('wrapListItemCommand waits for a prompt to be answered', async () => {
  jest.useFakeTimers()
  const uid = 9103
  const state = createFolderState()
  ExplorerStates.set(uid, state, state)
  const { promise, resolve } = Promise.withResolvers<boolean>()
  using _dialogRpc = DialogWorker.registerMockRpc({
    'ConfirmPrompt.prompt': () => promise,
  })
  const remove = ExplorerStates.wrapListItemCommand(async (startState) => {
    await ConfirmPrompt.confirm('delete?')
    return { ...startState, focusedIndex: 1 }
  })
  const focus = ExplorerStates.wrapListItemCommand(({ focusedIndex, ...rest }) => ({ ...rest, cutItems: [String(focusedIndex)], focusedIndex }))

  const removed = remove(uid)
  const focused = focus(uid)
  await jest.advanceTimersByTimeAsync(10_000)
  expect(ExplorerStates.get(uid).newState).toBe(state)
  resolve(true)
  await Promise.all([removed, focused])

  expect(ExplorerStates.get(uid).newState.cutItems).toStrictEqual(['1'])
})

test('wrapListItemCommandImmediate keeps the folder that was opened last', async () => {
  const uid = 9104
  const state = createFolderState()
  ExplorerStates.set(uid, state, state)
  const { promise, resolve } = Promise.withResolvers<void>()
  const open = ExplorerStates.wrapListItemCommandImmediate(async (startState, root: string) => {
    if (root === '/slow') {
      await promise
    }
    return { ...startState, items: [], root }
  })

  const slow = open(uid, '/slow')
  await open(uid, '/fast')
  resolve()
  await slow

  expect(ExplorerStates.get(uid).newState.root).toBe('/fast')
})

test('wrapListItemCommandImmediate keeps the focus that changed while a refresh was running', async () => {
  const uid = 9105
  const state = createFolderState()
  ExplorerStates.set(uid, state, state)
  const { promise, resolve } = Promise.withResolvers<void>()
  const refresh = ExplorerStates.wrapListItemCommandImmediate(async (startState) => {
    const { items } = startState
    await promise
    return { ...startState, items: [...items, { depth: 1, name: 'c.txt', selected: false, type: DirentType.File, uri: '/c.txt' }] }
  })
  const focus = ExplorerStates.wrapListItemCommand((state, focusedIndex: number) => ({ ...state, focusedIndex }))

  const refreshed = refresh(uid)
  await focus(uid, 1)
  resolve()
  await refreshed

  const { newState } = ExplorerStates.get(uid)
  expect(newState.items).toHaveLength(3)
  expect(newState.focusedIndex).toBe(1)
})
