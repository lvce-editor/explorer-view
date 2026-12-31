import { beforeEach, expect, jest, test } from '@jest/globals'
import { WhenExpression } from '@lvce-editor/constants'
import { createMockRpc } from '@lvce-editor/rpc'
import { createDefaultState } from '../src/parts/CreateDefaultState/CreateDefaultState.ts'
import * as ExplorerStates from '../src/parts/ExplorerStates/ExplorerStates.ts'
import * as FocusId from '../src/parts/FocusId/FocusId.ts'
import * as GetActions from '../src/parts/GetActions/GetActions.ts'
import * as GetActionsVirtualDom from '../src/parts/GetActionsVirtualDom/GetActionsVirtualDom.ts'
import * as RendererProcess from '../src/parts/RendererProcess/RendererProcess.ts'
import * as RenderWithHeader from '../src/parts/RenderWithHeader/RenderWithHeader.ts'

beforeEach(() => {
  ExplorerStates.clear()
  RendererProcess.set(createMockRpc({ commandMap: { 'Viewlet.queueCommands': () => 1 } }))
})

test('renderWithHeader - sends title and actions on the first call', async () => {
  const uid = 1
  const state = { ...createDefaultState(), root: '/workspace', uid }
  ExplorerStates.set(uid, state, state)

  const result = await RenderWithHeader.renderWithHeader(uid)

  expect(result.changed).toBe(true)
  expect(result.title).toBe('workspace')
  expect(result.actionsDom).toBeDefined()
  expect(result.commands).toStrictEqual([])
})

test('renderWithHeader - says nothing changed and omits title and actions on the next identical call', async () => {
  const uid = 2
  const state = { ...createDefaultState(), root: '/workspace', uid }
  ExplorerStates.set(uid, state, state)
  await RenderWithHeader.renderWithHeader(uid)

  const result = await RenderWithHeader.renderWithHeader(uid)

  expect(result).toStrictEqual({ actionsDom: undefined, changed: false, commands: [], title: undefined })
})

// A visible row, so that the view has a command to send.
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
  name: 'a.txt',
  posInSet: 1,
  selected: false,
  setSize: 1,
  uri: '/workspace/a.txt',
}

test('renderWithHeader - returns render commands without title or actions when only the view changed', async () => {
  const uid = 3
  const base = { ...createDefaultState(), root: '/workspace', uid }
  ExplorerStates.set(uid, base, base)
  await RenderWithHeader.renderWithHeader(uid)
  const newState = {
    ...base,
    focusWord: 'a',
    items: [{ depth: 0, name: 'a.txt', selected: false, type: 1, uri: '/workspace/a.txt' }],
    visibleExplorerItems: [visibleItem],
  }
  ExplorerStates.set(uid, base, newState, newState)

  const result = await RenderWithHeader.renderWithHeader(uid)

  expect(result.changed).toBe(true)
  expect(result.commands.length).toBeGreaterThan(0)
  expect(result.title).toBeUndefined()
  expect(result.actionsDom).toBeUndefined()
})

test('renderWithHeader - sends a changed title even when the view diff is empty', async () => {
  const uid = 4
  const base = { ...createDefaultState(), root: '/workspace', uid }
  ExplorerStates.set(uid, base, base)
  await RenderWithHeader.renderWithHeader(uid)
  const renamed = { ...base, root: '/other' }
  ExplorerStates.set(uid, renamed, renamed, renamed)

  const result = await RenderWithHeader.renderWithHeader(uid)

  expect(result.changed).toBe(true)
  expect(result.title).toBe('other')
  expect(result.actionsDom).toBeUndefined()
  expect(result.commands).toStrictEqual([])
})

test('renderWithHeader - sends changed actions even when the view diff is empty', async () => {
  const uid = 5
  const base = { ...createDefaultState(), root: '/workspace', uid }
  ExplorerStates.set(uid, base, base)
  await RenderWithHeader.renderWithHeader(uid)
  const readonly = { ...base, isReadonly: true }
  ExplorerStates.set(uid, readonly, readonly, readonly)

  const result = await RenderWithHeader.renderWithHeader(uid)

  expect(result.changed).toBe(true)
  expect(result.title).toBeUndefined()
  expect(result.actionsDom).toBeDefined()
})

test('renderWithHeader - takes title, actions and commands from the scheduled state', async () => {
  const uid = 6
  const scheduled = { ...createDefaultState(), root: '/scheduled', uid }
  const current = { ...scheduled, isReadonly: true, root: '/current' }
  ExplorerStates.set(uid, scheduled, current, scheduled)

  const result = await RenderWithHeader.renderWithHeader(uid)

  expect(result.title).toBe('scheduled')
  expect(result.actionsDom).toStrictEqual(GetActionsVirtualDom.getActionsVirtualDom(GetActions.getActions('/scheduled', false)))
  expect(ExplorerStates.get(uid).newState).toBe(current)
})

test('renderWithHeader - queues renderer commands and keeps focus context with the renderer worker', async () => {
  const queueCommands = jest.fn((_uid: number, _commands: readonly unknown[], _applyIfMounted: boolean) => 31)
  RendererProcess.set(createMockRpc({ commandMap: { 'Viewlet.queueCommands': queueCommands } }))
  const uid = 7
  const base = { ...createDefaultState(), root: '/workspace', uid }
  ExplorerStates.set(uid, base, base)
  await RenderWithHeader.renderWithHeader(uid)
  const focused = { ...base, focus: FocusId.List }
  ExplorerStates.set(uid, base, focused, focused)

  const result = await RenderWithHeader.renderWithHeader(uid)

  expect(queueCommands).toHaveBeenCalledWith(uid, [['Viewlet.focusSelector', uid, '.ListItems']], false)
  expect(result.commands).toStrictEqual([
    ['Viewlet.commitPending', uid, 31],
    ['Viewlet.setFocusContext', uid, WhenExpression.FocusExplorer],
  ])
  expect(result.changed).toBe(true)
})

test('renderWithHeader - reports a change without commands when the update was applied directly', async () => {
  const uid = 10
  const base = { ...createDefaultState(), root: '/workspace', uid }
  ExplorerStates.set(uid, base, base)
  await RenderWithHeader.renderWithHeader(uid)
  RendererProcess.set(createMockRpc({ commandMap: { 'Viewlet.queueCommands': () => 0 } }))
  const newState = { ...base, visibleExplorerItems: [visibleItem] }
  ExplorerStates.set(uid, base, newState, newState)

  const result = await RenderWithHeader.renderWithHeader(uid)

  expect(result).toStrictEqual({ actionsDom: undefined, changed: true, commands: [], title: undefined })
})

test('renderWithHeader - falls back to Explorer when the title cannot be computed', async () => {
  const uid = 8
  const state = { ...createDefaultState(), root: 'file:///%E0%A4%A', uid }
  ExplorerStates.set(uid, state, state)

  const result = await RenderWithHeader.renderWithHeader(uid)

  expect(result.title).toBe('Explorer')
})

test('renderWithHeader - reports no change and sends no css when css and tree are unchanged', async () => {
  const queueCommands = jest.fn((_uid: number, _commands: readonly unknown[], _applyIfMounted: boolean) => 1)
  RendererProcess.set(createMockRpc({ commandMap: { 'Viewlet.queueCommands': queueCommands } }))
  const uid = 12
  const base = { ...createDefaultState(), root: '/workspace', uid }
  const scrolled = { ...base, deltaY: 10 }
  ExplorerStates.set(uid, base, scrolled, scrolled)
  await RenderWithHeader.renderWithHeader(uid)
  const sameContent = { ...scrolled, visibleExplorerItems: [...scrolled.visibleExplorerItems] }
  ExplorerStates.set(uid, scrolled, sameContent, sameContent)

  const result = await RenderWithHeader.renderWithHeader(uid)

  expect(result).toStrictEqual({ actionsDom: undefined, changed: false, commands: [], title: undefined })
  expect(queueCommands).toHaveBeenCalledTimes(1)
})

test('renderWithHeader - sends unchanged css again after a failed queue', async () => {
  const queueCommands = jest.fn((_uid: number, _commands: readonly unknown[]): number => {
    throw new Error('renderer unavailable')
  })
  RendererProcess.set(createMockRpc({ commandMap: { 'Viewlet.queueCommands': queueCommands } }))
  const uid = 13
  const base = { ...createDefaultState(), root: '/workspace', uid }
  const scrolled = { ...base, deltaY: 10 }
  ExplorerStates.set(uid, base, scrolled, scrolled)
  await expect(RenderWithHeader.renderWithHeader(uid)).rejects.toThrow('renderer unavailable')

  const retryQueue = jest.fn((_uid: number, _commands: readonly unknown[], _applyIfMounted: boolean) => 1)
  RendererProcess.set(createMockRpc({ commandMap: { 'Viewlet.queueCommands': retryQueue } }))
  const sameContent = { ...scrolled, visibleExplorerItems: [...scrolled.visibleExplorerItems] }
  ExplorerStates.set(uid, scrolled, sameContent, sameContent)
  await RenderWithHeader.renderWithHeader(uid)

  expect(retryQueue.mock.calls[0][1]).toContainEqual(expect.arrayContaining(['Viewlet.setCss', uid]))
})

test('renderWithHeader - sends the header again after a failed queue', async () => {
  const queueCommands = jest.fn((_uid: number, _commands: readonly unknown[]): number => {
    throw new Error('renderer unavailable')
  })
  RendererProcess.set(createMockRpc({ commandMap: { 'Viewlet.queueCommands': queueCommands } }))
  const uid = 9
  const base = { ...createDefaultState(), root: '/workspace', uid }
  const focused = { ...base, focus: FocusId.List }
  ExplorerStates.set(uid, base, focused, focused)

  await expect(RenderWithHeader.renderWithHeader(uid)).rejects.toThrow('renderer unavailable')

  RendererProcess.set(createMockRpc({ commandMap: {} }))
  ExplorerStates.set(uid, focused, focused, focused)
  const retry = await RenderWithHeader.renderWithHeader(uid)

  expect(retry.title).toBe('workspace')
  expect(retry.actionsDom).toBeDefined()
})
