import { RendererWorker } from '@lvce-editor/rpc-registry'
import * as ViewletRegistry from '@lvce-editor/viewlet-registry'
import type { ExplorerState } from '../ExplorerState/ExplorerState.ts'
import * as CommandCompletion from '../CommandCompletion/CommandCompletion.ts'
import * as GetFileIcons from '../GetFileIcons/GetFileIcons.ts'
import * as GetGitIgnoreCandidateDirs from '../GetGitIgnoreCandidateDirs/GetGitIgnoreCandidateDirs.ts'
import * as GetGitIgnoredUris from '../GetGitIgnoredUris/GetGitIgnoredUris.ts'
import * as GetExplorerMaxLineY from '../GetMaxLineY/GetMaxLineY.ts'
import * as GetVisibleExplorerItems from '../GetVisibleExplorerItems/GetVisibleExplorerItems.ts'
import * as InputSource from '../InputSource/InputSource.ts'
import { keepDragState } from '../KeepDragState/KeepDragState.ts'
import { syncExpandedPaths } from '../SyncExpandedPaths/SyncExpandedPaths.ts'

const { clear: clearStates, get, getCommandIds, registerCommands, set, wrapGetter } = ViewletRegistry.create<ExplorerState>()

export { get, getCommandIds, registerCommands, set, wrapGetter }

interface Fn<T extends any[]> {
  (state: ExplorerState, ...args: T): ExplorerState | Promise<ExplorerState>
}

const commandQueues = new Map<number, Promise<void>>()
const gitIgnoreApplyDelay = 100

const updateGitIgnoreCache = (
  items: ExplorerState['items'],
  gitIgnoreCache: ExplorerState['gitIgnoreCache'],
  sourceControlIgnoredUris: readonly string[],
): ExplorerState['gitIgnoreCache'] => {
  const ignoredUriSet = new Set(sourceControlIgnoredUris)
  const updatedCache = { ...gitIgnoreCache }
  for (const item of items) {
    updatedCache[item.uri] = ignoredUriSet.has(item.uri)
  }
  return updatedCache
}

interface PendingGitIgnoreUpdate {
  readonly run: () => void
  readonly timer: NodeJS.Timeout
}

const pendingGitIgnoreUpdates = new Map<number, PendingGitIgnoreUpdate>()

interface RenderedHeader {
  readonly actionsKey: string
  readonly title: string
}

// The title and actions last sent to the renderer for each explorer, so unchanged values can be left out.
const renderedHeaders = new Map<number, RenderedHeader>()

export const getRenderedHeader = (uid: number): RenderedHeader | undefined => {
  return renderedHeaders.get(uid)
}

export const setRenderedHeader = (uid: number, header: RenderedHeader): void => {
  renderedHeaders.set(uid, header)
}

export const clearRenderedHeader = (uid: number): void => {
  renderedHeaders.delete(uid)
}

// The css last sent to the renderer process for each explorer, so unchanged css can be left out.
const renderedCss = new Map<number, string>()

export const getRenderedCss = (uid: number): string | undefined => {
  return renderedCss.get(uid)
}

export const setRenderedCss = (uid: number, css: string): void => {
  renderedCss.set(uid, css)
}

export const clearRenderedCss = (uid: number): void => {
  renderedCss.delete(uid)
}

const hasExplorerState = (uid: number): boolean => {
  return Boolean(get(uid))
}

export const clear = (): void => {
  for (const { timer } of pendingGitIgnoreUpdates.values()) {
    clearTimeout(timer)
  }
  pendingGitIgnoreUpdates.clear()
  renderedHeaders.clear()
  renderedCss.clear()
  clearStates()
}

interface CommandRunResult {
  readonly completion: Promise<void> | undefined
}

const runQueuedCommand = async (previousCommand: Promise<void> | undefined, command: () => Promise<CommandRunResult>): Promise<CommandRunResult> => {
  await previousCommand
  return command()
}

const waitForStateCommand = async (command: Promise<CommandRunResult>): Promise<void> => {
  try {
    await command
  } catch {
    // Keep the queue usable after returning the error to the command caller
  }
}

const enqueueCommand = async (id: number, command: () => Promise<CommandRunResult>): Promise<void> => {
  const stateCommand = runQueuedCommand(commandQueues.get(id), command)
  const queuedStateCommand = waitForStateCommand(stateCommand)
  commandQueues.set(id, queuedStateCommand)
  let result: CommandRunResult
  try {
    result = await stateCommand
  } finally {
    if (commandQueues.get(id) === queuedStateCommand) {
      commandQueues.delete(id)
    }
  }
  await result.completion
}

const hasSameVisibleExplorerItemInputs = (oldState: ExplorerState, newState: ExplorerState): boolean => {
  return (
    oldState.accessibilityEnabled === newState.accessibilityEnabled &&
    oldState.items === newState.items &&
    oldState.minLineY === newState.minLineY &&
    oldState.height === newState.height &&
    oldState.itemHeight === newState.itemHeight &&
    oldState.focusedIndex === newState.focusedIndex &&
    oldState.editingIndex === newState.editingIndex &&
    oldState.editingSessionId === newState.editingSessionId &&
    oldState.editingIcon === newState.editingIcon &&
    oldState.cutItems === newState.cutItems &&
    oldState.editingErrorMessage === newState.editingErrorMessage &&
    oldState.dropTargets === newState.dropTargets &&
    oldState.movingUris === newState.movingUris &&
    oldState.fileIconCache === newState.fileIconCache &&
    oldState.decorations === newState.decorations &&
    oldState.useChevrons === newState.useChevrons &&
    oldState.sourceControlIgnoredUris === newState.sourceControlIgnoredUris
  )
}

const hasSameDragDataInputs = (oldState: ExplorerState, newState: ExplorerState): boolean => {
  return oldState.isPointerDown === newState.isPointerDown && oldState.pointerDownIndex === newState.pointerDownIndex
}

export const updateGitIgnoredUris = (state: ExplorerState, generation: number, sourceControlIgnoredUris: readonly string[]): ExplorerState => {
  const { gitIgnoreCache, gitIgnoreGeneration, items } = state
  if (gitIgnoreGeneration !== generation) {
    return state
  }
  return {
    ...state,
    gitIgnoreCache: updateGitIgnoreCache(items, gitIgnoreCache, sourceControlIgnoredUris),
    sourceControlIgnoredUris,
  }
}

const getCachedGitIgnoredUris = (
  items: ExplorerState['items'],
  sourceControlIgnoredUris: readonly string[],
  gitIgnoreCache: ExplorerState['gitIgnoreCache'] = {},
): readonly string[] => {
  const ignoredUris = new Set(sourceControlIgnoredUris)
  let changed = false
  for (const item of items) {
    if (Object.hasOwn(gitIgnoreCache, item.uri)) {
      if (gitIgnoreCache[item.uri]) {
        if (!ignoredUris.has(item.uri)) {
          ignoredUris.add(item.uri)
          changed = true
        }
      } else {
        changed = ignoredUris.delete(item.uri) || changed
      }
    }
  }
  return changed ? [...ignoredUris] : sourceControlIgnoredUris
}

const scheduleGitIgnoredUrisUpdate = (uid: number, generation: number, sourceControlIgnoredUris: readonly string[]): void => {
  const previous = pendingGitIgnoreUpdates.get(uid)
  if (previous) {
    clearTimeout(previous.timer)
  }
  const run = (): void => {
    pendingGitIgnoreUpdates.delete(uid)
    if (!hasExplorerState(uid)) {
      return
    }
    void RendererWorker.invoke('Viewlet.executeViewletCommand', uid, 'updateGitIgnoredUris', generation, sourceControlIgnoredUris).catch(() => {
      // Ignored decorations are optional and must not block explorer interaction.
    })
  }
  const timer = setTimeout(run, gitIgnoreApplyDelay)
  pendingGitIgnoreUpdates.set(uid, { run, timer })
}

const postponeGitIgnoredUrisUpdate = (uid: number): void => {
  const pending = pendingGitIgnoreUpdates.get(uid)
  if (!pending) {
    return
  }
  clearTimeout(pending.timer)
  const timer = setTimeout(pending.run, gitIgnoreApplyDelay)
  pendingGitIgnoreUpdates.set(uid, { run: pending.run, timer })
}

const maybeScheduleGitIgnoredUrisUpdate = (oldState: ExplorerState, newState: ExplorerState): void => {
  if (
    !newState.gitIgnoreDecorations ||
    (oldState.items === newState.items && oldState.gitIgnoreGeneration === newState.gitIgnoreGeneration) ||
    oldState.sourceControlIgnoredUris !== newState.sourceControlIgnoredUris
  ) {
    return
  }
  const { gitIgnoreDecorations, gitIgnoreGeneration, items, pathSeparator, root, uid } = newState
  setTimeout(() => {
    if (!hasExplorerState(uid)) {
      return
    }
    void GetGitIgnoredUris.getGitIgnoredUris(root, items, pathSeparator, gitIgnoreDecorations, newState.applicationId)
      .then((sourceControlIgnoredUris) => {
        if (!hasExplorerState(uid) || get(uid).newState.gitIgnoreGeneration !== gitIgnoreGeneration) {
          return
        }
        scheduleGitIgnoredUrisUpdate(uid, gitIgnoreGeneration, sourceControlIgnoredUris)
      })
      .catch(() => {
        // Ignored decorations are optional and must not block explorer interaction.
      })
  }, 0)
}

const updateGitIgnoreState = (previousState: ExplorerState, state: ExplorerState): ExplorerState => {
  const { gitIgnoreCache, gitIgnoreDecorations, items, root, sourceControlIgnoredUris } = state
  if (gitIgnoreDecorations) {
    if (root !== previousState.root) {
      const hasFreshGitIgnoreResults = sourceControlIgnoredUris !== previousState.sourceControlIgnoredUris
      const nextGitIgnoreCache = hasFreshGitIgnoreResults
        ? updateGitIgnoreCache(items, Object.create(null), sourceControlIgnoredUris)
        : Object.create(null)
      return {
        ...state,
        gitIgnoreCache: nextGitIgnoreCache,
        sourceControlIgnoredUris: hasFreshGitIgnoreResults ? sourceControlIgnoredUris : [],
      }
    }
    const nextGitIgnoreCache =
      sourceControlIgnoredUris === previousState.sourceControlIgnoredUris
        ? gitIgnoreCache
        : updateGitIgnoreCache(items, gitIgnoreCache, sourceControlIgnoredUris)
    return {
      ...state,
      gitIgnoreCache: nextGitIgnoreCache,
      sourceControlIgnoredUris: getCachedGitIgnoredUris(items, sourceControlIgnoredUris, nextGitIgnoreCache),
    }
  }
  return {
    ...state,
    gitIgnoreCache: Object.create(null),
    sourceControlIgnoredUris: sourceControlIgnoredUris.length === 0 ? sourceControlIgnoredUris : [],
  }
}

const syncGitIgnoreWatcher = async (uid: number, state: ExplorerState): Promise<void> => {
  const { gitIgnoreDecorations, items, pathSeparator, root } = state
  const directories = gitIgnoreDecorations ? GetGitIgnoreCandidateDirs.getGitIgnoreCandidateDirs(root, items, pathSeparator) : []
  try {
    await RendererWorker.invoke('FileWatcher.watchGitIgnore', uid, root, directories)
  } catch {
    // Older runtimes and virtual filesystems may not support disk watching.
  }
}

// For example a refresh that read the previous workspace folder and finishes after another folder was opened.
const isForPreviousRoot = (startState: ExplorerState, commandState: ExplorerState, currentState: ExplorerState): boolean => {
  const { root } = startState
  return commandState.root === root && currentState.root !== root
}

const wrapListItemCommandInternal = <T extends any[]>(fn: Fn<T>, queued: boolean): ((id: number, ...args: T) => Promise<void>) => {
  const runCommand = async (id: number, ...args: T): Promise<CommandRunResult> => {
    const { newState } = get(id)
    const commandState = await fn(newState, ...args)
    const completion = CommandCompletion.take(commandState)
    const syncedState = syncExpandedPaths(commandState)
    const { newState: currentState } = get(id)
    if (newState === syncedState || isForPreviousRoot(newState, syncedState, currentState)) {
      return {
        completion,
      }
    }
    const rawUpdatedState = queued ? syncedState : keepDragState(newState, syncedState, currentState)
    const gitIgnoreInputsChanged =
      newState.items !== rawUpdatedState.items ||
      newState.root !== rawUpdatedState.root ||
      newState.pathSeparator !== rawUpdatedState.pathSeparator ||
      newState.gitIgnoreDecorations !== rawUpdatedState.gitIgnoreDecorations
    const updatedState = updateGitIgnoreState(
      newState,
      gitIgnoreInputsChanged
        ? {
            ...rawUpdatedState,
            gitIgnoreGeneration: newState.gitIgnoreGeneration + 1,
          }
        : rawUpdatedState,
    )
    const { fileIconCache, height, itemHeight, items, minLineY } = updatedState
    const intermediate = get(id)
    set(id, intermediate.oldState, updatedState, intermediate.scheduledState)
    if (gitIgnoreInputsChanged) {
      void syncGitIgnoreWatcher(id, updatedState)
    }
    maybeScheduleGitIgnoredUrisUpdate(newState, updatedState)
    if (hasSameVisibleExplorerItemInputs(intermediate.newState, updatedState)) {
      if (
        updatedState.inputSource === InputSource.User ||
        !hasSameDragDataInputs(intermediate.newState, updatedState) ||
        intermediate.newState.focus !== updatedState.focus ||
        intermediate.newState.focused !== updatedState.focused ||
        intermediate.newState.version !== updatedState.version
      ) {
        set(id, intermediate.oldState, updatedState)
      }
      return {
        completion,
      }
    }
    const maxLineY = GetExplorerMaxLineY.getExplorerMaxLineY(minLineY, height, itemHeight, items.length)
    const visible = items.slice(minLineY, maxLineY)
    const { icons, newFileIconCache } = await GetFileIcons.getFileIcons(visible, fileIconCache)
    const intermediate2 = get(id)
    if (intermediate2.newState.root !== updatedState.root) {
      return {
        completion,
      }
    }
    const latestState = keepDragState(updatedState, updatedState, intermediate2.newState)
    const {
      cutItems,
      decorations,
      dropTargets,
      editingErrorMessage,
      editingIcon,
      editingIndex,
      focusedIndex,
      movingUris,
      sourceControlIgnoredUris,
      useChevrons,
    } = latestState
    const visibleExplorerItems = GetVisibleExplorerItems.getVisibleExplorerItems(
      items,
      minLineY,
      maxLineY,
      focusedIndex,
      editingIndex,
      editingErrorMessage,
      icons,
      useChevrons,
      dropTargets,
      editingIcon,
      movingUris.length === 0 ? cutItems : [...cutItems, ...movingUris],
      sourceControlIgnoredUris,
      decorations,
    )
    const finalState: ExplorerState = {
      ...latestState,
      fileIconCache: newFileIconCache,
      icons,
      maxLineY,
      visibleExplorerItems,
    }
    set(id, intermediate2.oldState, finalState)
    return {
      completion,
    }
  }
  if (!queued) {
    return async (id: number, ...args: T): Promise<void> => {
      try {
        const result = await runCommand(id, ...args)
        await result.completion
      } finally {
        postponeGitIgnoredUrisUpdate(id)
      }
    }
  }
  const wrappedCommand = async (id: number, ...args: T): Promise<void> => {
    try {
      await enqueueCommand(id, () => runCommand(id, ...args))
    } finally {
      postponeGitIgnoredUrisUpdate(id)
    }
  }
  return wrappedCommand
}

export const wrapListItemCommand = <T extends any[]>(fn: Fn<T>): ((id: number, ...args: T) => Promise<void>) => {
  return wrapListItemCommandInternal(fn, true)
}

export const wrapListItemCommandImmediate = <T extends any[]>(fn: Fn<T>): ((id: number, ...args: T) => Promise<void>) => {
  return wrapListItemCommandInternal(fn, false)
}
