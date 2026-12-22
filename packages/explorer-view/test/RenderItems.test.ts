import { test, expect } from '@jest/globals'
import { createDefaultState } from '../src/parts/CreateDefaultState/CreateDefaultState.ts'
import * as DomEventListenerFunctions from '../src/parts/DomEventListenerFunctions/DomEventListenerFunctions.ts'
import { renderItems } from '../src/parts/RenderItems/RenderItems.ts'

test('renderItems - basic', () => {
  const oldState = createDefaultState()
  const newState = {
    ...createDefaultState(),
    focused: true,
    items: [
      {
        depth: 0,
        name: 'test',
        selected: false,
        type: 1,
        uri: '/test',
      },
    ],
    width: 500,
  }
  const result = renderItems(oldState, newState)
  expect(result[0]).toBe('Viewlet.setDom2')
  expect(result[1]).toBeDefined()
})

test('renderItems - narrow width', () => {
  const oldState = createDefaultState()
  const newState = {
    ...createDefaultState(),
    focused: true,
    items: [
      {
        depth: 0,
        name: 'test',
        selected: false,
        type: 1,
        uri: '/test',
      },
    ],
    width: 400,
  }
  const result = renderItems(oldState, newState)
  expect(result[0]).toBe('Viewlet.setDom2')
  expect(result[1]).toBeDefined()
})

test('renderItems - load error message', () => {
  const oldState = createDefaultState()
  const newState = {
    ...createDefaultState(),
    errorCode: 'EACCES',
    errorMessage: 'permission was denied',
    focused: true,
    hasError: true,
    items: [
      {
        depth: 0,
        name: 'test',
        selected: false,
        type: 1,
        uri: '/test',
      },
    ],
    root: '/workspace',
  }
  const result = renderItems(oldState, newState)
  const dom = result[2]
  expect(dom).not.toStrictEqual(
    expect.arrayContaining([
      expect.objectContaining({
        className: 'ListItems',
      }),
    ]),
  )
  expect(dom).toStrictEqual(
    expect.arrayContaining([
      expect.objectContaining({
        text: 'Could not open folder. Permission was denied. Error code: EACCES.',
      }),
    ]),
  )
})

test('renderItems - remote load error shows diagnostic details and code', () => {
  const oldState = createDefaultState()
  const newState = {
    ...createDefaultState(),
    errorCode: 'E_REMOTE_BACKEND_WEBSOCKET_ERROR',
    errorMessage: 'Remote workspace backend WebSocket failed: Received unexpected server response: 503',
    hasError: true,
    root: 'remote-ssh://example.com/workspace',
  }
  const result = renderItems(oldState, newState)
  const dom = result[2]
  expect(dom).toStrictEqual(
    expect.arrayContaining([
      expect.objectContaining({
        text: 'Could not open folder. Remote workspace backend WebSocket failed: Received unexpected server response: 503. Error code: E_REMOTE_BACKEND_WEBSOCKET_ERROR.',
      }),
    ]),
  )
})

test('renderItems - editing and load error messages are both passed and load error mode is used', () => {
  const oldState = createDefaultState()
  const newState = {
    ...createDefaultState(),
    editingErrorMessage: 'file already exists',
    errorCode: 'EACCES',
    errorMessage: 'permission was denied',
    hasError: true,
    root: '/workspace',
  }
  const result = renderItems(oldState, newState)
  const dom = result[2]
  expect(dom).not.toStrictEqual(
    expect.arrayContaining([
      expect.objectContaining({
        className: 'ListItems',
      }),
    ]),
  )
  expect(dom).toStrictEqual(
    expect.arrayContaining([
      expect.objectContaining({
        text: 'Could not open folder. Permission was denied. Error code: EACCES.',
      }),
    ]),
  )
})

test('renderItems - missing folder load error shows friendly message and button', () => {
  const oldState = createDefaultState()
  const newState = {
    ...createDefaultState(),
    errorCode: 'ENOENT',
    errorMessage: 'the folder does not exist',
    hasError: true,
    root: '/workspace/missing-folder',
    width: 500,
  }
  const result = renderItems(oldState, newState)
  const dom = result[2]
  expect(dom).toStrictEqual(
    expect.arrayContaining([
      expect.objectContaining({
        text: 'Could not open "/workspace/missing-folder" because the folder does not exist. It may have been moved or deleted. Error code: ENOENT.',
      }),
      expect.objectContaining({
        className: 'Button ButtonPrimary ButtonWide',
        name: 'OpenFolder',
        onClick: DomEventListenerFunctions.HandleClickOpenFolder,
      }),
      expect.objectContaining({
        text: 'Open another folder',
      }),
    ]),
  )
})

test('renderItems - displays a fallback code for load errors without a code', () => {
  const oldState = createDefaultState()
  const newState = { ...oldState, errorMessage: 'connection failed', hasError: true }
  expect(renderItems(oldState, newState)[2]).toStrictEqual(
    expect.arrayContaining([expect.objectContaining({ text: 'Could not open folder. Connection failed. Error code: E_EXPLORER_LOAD_FAILED.' })]),
  )
})

test('renderItems - local Electron workspaces prevent the HTML drag before requesting native dragging', () => {
  const state = {
    ...createDefaultState(),
    focusedIndex: 0,
    initial: false,
    items: [{ depth: 1, name: 'a.txt', posInSet: 1, selected: false, setSize: 1, type: 7, uri: '/a.txt' }],
    platform: 2,
    root: '/',
  }
  const dom = renderItems(state, state)[2] as readonly { readonly onDragStart?: number; readonly role?: string }[]
  expect(dom.find((node) => node.role === 'tree')?.onDragStart).toBe(DomEventListenerFunctions.HandleNativeDragStart)
})

test('renderItems - displays workspace progress instead of stale explorer content', () => {
  const oldState = createDefaultState()
  const newState = {
    ...oldState,
    root: 'remote-ssh://example.com/workspace',
    workspaceProgressMessage: 'Opening Remote Workspace…',
  }

  expect(renderItems(oldState, newState)[2]).toStrictEqual(
    expect.arrayContaining([
      expect.objectContaining({
        role: 'status',
      }),
      expect.objectContaining({
        text: 'Opening Remote Workspace…',
      }),
    ]),
  )
})
