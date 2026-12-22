import { beforeEach, expect, jest, test } from '@jest/globals'
import { WhenExpression } from '@lvce-editor/constants'
import { createMockRpc } from '@lvce-editor/rpc'
import { createDefaultState } from '../src/parts/CreateDefaultState/CreateDefaultState.ts'
import * as DiffType from '../src/parts/DiffType/DiffType.ts'
import * as ExplorerStates from '../src/parts/ExplorerStates/ExplorerStates.ts'
import * as FocusId from '../src/parts/FocusId/FocusId.ts'
import * as Render2 from '../src/parts/Render2/Render2.ts'
import * as RendererProcess from '../src/parts/RendererProcess/RendererProcess.ts'

beforeEach(() => {
  ExplorerStates.clear()
})

test('render2 - returns renderer commands when no direct renderer is connected', async () => {
  const uid = 3
  const oldState = { ...createDefaultState(), uid }
  const newState = {
    ...oldState,
    items: [...oldState.items],
  }
  ExplorerStates.set(uid, oldState, newState)

  await expect(Render2.render2(uid, [])).resolves.toStrictEqual([['Viewlet.setTreePatches', uid, []]])
})

test('render2 - preserves state changes that were not scheduled for rendering', async () => {
  const uid = 4
  const renderedState = { ...createDefaultState(), focusWord: 'b', uid }
  const currentState = { ...renderedState, focusWord: '' }
  ExplorerStates.set(uid, renderedState, currentState, renderedState)

  await Render2.render2(uid, [])

  expect(ExplorerStates.get(uid)).toStrictEqual({
    newState: currentState,
    oldState: renderedState,
    scheduledState: renderedState,
  })
})

test('render2 - returns a commit marker when the renderer process asks for a commit', async () => {
  const queueCommands = jest.fn((_uid: number, _commands: readonly unknown[], _applyIfMounted: boolean) => 17)
  RendererProcess.set(
    createMockRpc({
      commandMap: {
        'Viewlet.queueCommands': queueCommands,
      },
    }),
  )
  const uid = 1
  const staleDiffResult = [DiffType.RenderFocus]
  const oldState = createDefaultState()
  const newState = {
    ...oldState,
    items: [...oldState.items],
  }
  ExplorerStates.set(uid, oldState, newState)
  const result = await Render2.render2(uid, staleDiffResult)

  expect(queueCommands).toHaveBeenCalledWith(uid, [['Viewlet.setTreePatches', 1, []]], true)
  expect(result).toStrictEqual([['Viewlet.commitPending', uid, 17]])
})

test('render2 - leaves focus context management with the renderer worker', async () => {
  const queueCommands = jest.fn((_uid: number, _commands: readonly unknown[], _applyIfMounted: boolean) => 23)
  RendererProcess.set(createMockRpc({ commandMap: { 'Viewlet.queueCommands': queueCommands } }))
  const uid = 2
  const oldState = { ...createDefaultState(), uid }
  const newState = { ...oldState, focus: FocusId.List }
  ExplorerStates.set(uid, oldState, newState)

  const result = await Render2.render2(uid, [])

  expect(queueCommands).toHaveBeenCalledWith(uid, [['Viewlet.focusSelector', uid, '.ListItems']], false)
  expect(result).toStrictEqual([
    ['Viewlet.commitPending', uid, 23],
    ['Viewlet.setFocusContext', uid, WhenExpression.FocusExplorer],
  ])
})

test('render2 - skips queueCommands when there are no renderer commands', async () => {
  const queueCommands = jest.fn((_uid: number, _commands: readonly unknown[], _applyIfMounted: boolean) => 29)
  RendererProcess.set(createMockRpc({ commandMap: { 'Viewlet.queueCommands': queueCommands } }))
  const uid = 5
  const state = { ...createDefaultState(), uid }
  ExplorerStates.set(uid, state, state)

  const result = await Render2.render2(uid, [])

  expect(queueCommands).not.toHaveBeenCalled()
  expect(result).toStrictEqual([])
})

test('render2 - returns no commands when the renderer process applied the update directly', async () => {
  const queueCommands = jest.fn((_uid: number, _commands: readonly unknown[], _applyIfMounted: boolean) => 0)
  RendererProcess.set(createMockRpc({ commandMap: { 'Viewlet.queueCommands': queueCommands } }))
  const uid = 6
  const oldState = { ...createDefaultState(), uid }
  const newState = { ...oldState, items: [...oldState.items] }
  ExplorerStates.set(uid, oldState, newState)

  const result = await Render2.render2(uid, [])

  expect(queueCommands).toHaveBeenCalledWith(uid, [['Viewlet.setTreePatches', uid, []]], true)
  expect(result).toStrictEqual([])
})

test('render2 - waits for a commit on the first render', async () => {
  const queueCommands = jest.fn((_uid: number, _commands: readonly unknown[], _applyIfMounted: boolean) => 37)
  RendererProcess.set(createMockRpc({ commandMap: { 'Viewlet.queueCommands': queueCommands } }))
  const uid = 7
  const oldState = { ...createDefaultState(), initial: true, uid }
  const newState = { ...oldState, initial: false, items: [...oldState.items] }
  ExplorerStates.set(uid, oldState, newState)

  const result = await Render2.render2(uid, [])

  expect(queueCommands).toHaveBeenCalledWith(uid, expect.any(Array), false)
  expect(result).toStrictEqual([['Viewlet.commitPending', uid, 37]])
})

test('render2 - waits for a commit when the update also changes focus', async () => {
  const queueCommands = jest.fn((_uid: number, _commands: readonly unknown[], _applyIfMounted: boolean) => 41)
  RendererProcess.set(createMockRpc({ commandMap: { 'Viewlet.queueCommands': queueCommands } }))
  const uid = 8
  const oldState = { ...createDefaultState(), uid }
  const newState = { ...oldState, focus: FocusId.List, focused: true, items: [...oldState.items] }
  ExplorerStates.set(uid, oldState, newState)

  const result = await Render2.render2(uid, [])

  expect(queueCommands).toHaveBeenCalledWith(
    uid,
    [
      ['Viewlet.setTreePatches', uid, []],
      ['Viewlet.focusSelector', uid, '.ListItems'],
    ],
    false,
  )
  expect(result).toStrictEqual([
    ['Viewlet.commitPending', uid, 41],
    ['Viewlet.setFocusContext', uid, WhenExpression.FocusExplorer],
  ])
})
