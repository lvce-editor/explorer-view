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

  await expect(Render2.render2(uid, [])).resolves.toStrictEqual([])
})

test('render2 - does not queue unchanged css or empty tree patches for the renderer process', async () => {
  const queueCommands = jest.fn((_uid: number, _commands: readonly unknown[], _applyIfMounted: boolean) => 1)
  RendererProcess.set(createMockRpc({ commandMap: { 'Viewlet.queueCommands': queueCommands } }))
  const uid = 21
  const base = { ...createDefaultState(), uid }
  const scrolled = { ...base, deltaY: 10 }
  ExplorerStates.set(uid, base, scrolled, scrolled)
  await Render2.render2(uid, [])
  expect(queueCommands).toHaveBeenCalledTimes(1)
  expect(queueCommands.mock.calls[0][1]).toContainEqual(expect.arrayContaining(['Viewlet.setCss', uid]))

  // A new visibleExplorerItems array with the same content gives the same css and no tree change, so nothing is sent.
  const sameContent = { ...scrolled, visibleExplorerItems: [...scrolled.visibleExplorerItems] }
  ExplorerStates.set(uid, scrolled, sameContent, sameContent)
  const result = await Render2.render2(uid, [])

  expect(result).toStrictEqual([])
  expect(queueCommands).toHaveBeenCalledTimes(1)
})

test('render2 - sends css again when it changes back to an earlier value', async () => {
  const queueCommands = jest.fn((_uid: number, _commands: readonly unknown[], _applyIfMounted: boolean) => 1)
  RendererProcess.set(createMockRpc({ commandMap: { 'Viewlet.queueCommands': queueCommands } }))
  const uid = 22
  const base = { ...createDefaultState(), uid }
  const first = { ...base, deltaY: 10 }
  ExplorerStates.set(uid, base, first, first)
  await Render2.render2(uid, [])
  const second = { ...first, deltaY: 20 }
  ExplorerStates.set(uid, first, second, second)
  await Render2.render2(uid, [])
  const third = { ...second, deltaY: 10 }
  ExplorerStates.set(uid, second, third, third)
  await Render2.render2(uid, [])

  const sentCssCounts = queueCommands.mock.calls.map(
    (call) => (call[1] as readonly (readonly unknown[])[]).filter((command) => command[0] === 'Viewlet.setCss').length,
  )
  expect(sentCssCounts).toStrictEqual([1, 1, 1])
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

// A visible row, so that the update has a command to send.
const visibleItem = {
  ariaExpanded: undefined,
  chevron: 0,
  className: 'file Indent-10',
  depth: 0,
  hasEditingError: false,
  icon: 'file',
  id: '1',
  index: 0,
  isCut: false,
  isEditing: false,
  isIgnored: false,
  name: 'test.txt',
  posInSet: 1,
  selected: false,
  setSize: 1,
  uri: '/test.txt',
}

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
    visibleExplorerItems: [visibleItem],
  }
  ExplorerStates.set(uid, oldState, newState)
  const result = await Render2.render2(uid, staleDiffResult)

  expect(queueCommands).toHaveBeenCalledTimes(1)
  expect(queueCommands.mock.calls[0][2]).toBe(true)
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
  const newState = { ...oldState, visibleExplorerItems: [visibleItem] }
  ExplorerStates.set(uid, oldState, newState)

  const result = await Render2.render2(uid, [])

  expect(queueCommands).toHaveBeenCalledTimes(1)
  expect(result).toStrictEqual([])
})

test('render2 - sends nothing when the only change is a new visible items array with the same content', async () => {
  const queueCommands = jest.fn((_uid: number, _commands: readonly unknown[], _applyIfMounted: boolean) => 1)
  RendererProcess.set(createMockRpc({ commandMap: { 'Viewlet.queueCommands': queueCommands } }))
  const uid = 9
  const base = { ...createDefaultState(), uid }
  const rendered = { ...base, visibleExplorerItems: [visibleItem] }
  ExplorerStates.set(uid, base, rendered)
  await Render2.render2(uid, [])
  queueCommands.mockClear()
  const sameContent = { ...rendered, visibleExplorerItems: [...rendered.visibleExplorerItems] }
  ExplorerStates.set(uid, rendered, sameContent)

  const result = await Render2.render2(uid, [])

  expect(queueCommands).not.toHaveBeenCalled()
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

  expect(queueCommands).toHaveBeenCalledWith(uid, [['Viewlet.focusSelector', uid, '.ListItems']], false)
  expect(result).toStrictEqual([
    ['Viewlet.commitPending', uid, 41],
    ['Viewlet.setFocusContext', uid, WhenExpression.FocusExplorer],
  ])
})
