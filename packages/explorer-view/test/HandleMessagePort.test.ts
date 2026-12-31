import { expect, jest, test } from '@jest/globals'
import { createMockRpc, PlainMessagePortRpcParent } from '@lvce-editor/rpc'
import { RendererProcess as RendererProcessRegistry, RendererWorker } from '@lvce-editor/rpc-registry'
import { createDefaultState } from '../src/parts/CreateDefaultState/CreateDefaultState.ts'
import * as ExplorerStates from '../src/parts/ExplorerStates/ExplorerStates.ts'
import * as FocusId from '../src/parts/FocusId/FocusId.ts'
import { handleMessagePort } from '../src/parts/HandleMessagePort/HandleMessagePort.ts'
import * as RendererProcess from '../src/parts/RendererProcess/RendererProcess.ts'

test('connects the view directly to the renderer process', async () => {
  const queueCommands = jest.fn((_uid: number, _commands: readonly unknown[]) => 31)
  const { port1, port2 } = new MessageChannel()
  const rendererProcessRpc = await PlainMessagePortRpcParent.create({
    commandMap: { 'Viewlet.queueCommands': queueCommands },
    messagePort: port1,
  })
  const handleEvent = jest.fn(async (_uid: number, _value: string) => {})

  await handleMessagePort(port2, {
    'Explorer.handleEvent': handleEvent,
  })
  expect(RendererProcess.isConnected()).toBe(true)
  await expect(RendererProcess.invoke('Viewlet.queueCommands', 7, [['Viewlet.setDom2', 7, []]])).resolves.toBe(31)
  expect(queueCommands).toHaveBeenCalledWith(7, [['Viewlet.setDom2', 7, []]])

  const requestRender = jest.fn(async (_uid: number) => {})
  const focusRequested = Promise.withResolvers<void>()
  const focus = jest.fn(() => {
    focusRequested.resolve()
  })
  RendererWorker.set(
    Object.assign(
      createMockRpc({
        commandMap: {
          'Main.focus': focus,
          'Viewlet.requestRender': requestRender,
        },
      }),
      { dispose: jest.fn() },
    ),
  )
  await rendererProcessRpc.invoke('Viewlet.executeViewletCommand', 7, 'handleEvent', 'hello')
  expect(handleEvent).toHaveBeenCalledWith(7, 'hello')
  expect(requestRender).toHaveBeenCalledWith(7)
  RendererProcess.requestPostRenderFocus(7)
  await rendererProcessRpc.invoke('Viewlet.executeViewletCommand', 7, 'handleEvent', 'world')
  await focusRequested.promise
  expect(focus).toHaveBeenCalledTimes(1)
  await expect(rendererProcessRpc.invoke('Viewlet.executeViewletCommand', 7, 'missing')).rejects.toThrow('Viewlet command not found: missing')

  await RendererProcessRegistry.dispose()
  await RendererWorker.dispose()
  await rendererProcessRpc.dispose()
})

test('keeps the renderer process rpc for a secondary direct connection', async () => {
  const queueCommands = jest.fn((_uid: number, _commands: readonly unknown[]) => 31)
  RendererProcessRegistry.set(
    Object.assign(
      createMockRpc({
        commandMap: { 'Viewlet.queueCommands': queueCommands },
      }),
      { dispose: jest.fn() },
    ),
  )
  const { port1, port2 } = new MessageChannel()

  await handleMessagePort(port2, {}, false)

  expect(RendererProcess.invoke('Viewlet.queueCommands', 7, [])).toBe(31)
  expect(queueCommands).toHaveBeenCalledWith(7, [])

  port1.close()
  port2.close()
  await RendererProcessRegistry.dispose()
})

test('finishes the command after the editor has been focused', async () => {
  const { port1, port2 } = new MessageChannel()
  const rendererProcessRpc = await PlainMessagePortRpcParent.create({ commandMap: {}, messagePort: port1 })
  await handleMessagePort(port2, {
    'Explorer.acceptEdit'(uid: number) {
      RendererProcess.requestPostRenderFocus(uid)
    },
  })
  const events: string[] = []
  const focusStarted = Promise.withResolvers<void>()
  const focusFinished = Promise.withResolvers<void>()
  RendererWorker.set(
    Object.assign(
      createMockRpc({
        commandMap: {
          async 'Main.focus'() {
            focusStarted.resolve()
            await focusFinished.promise
            events.push('focus')
          },
          'Viewlet.requestRender'() {
            events.push('render')
          },
        },
      }),
      { dispose: jest.fn() },
    ),
  )

  const executeCommand = async (): Promise<void> => {
    await rendererProcessRpc.invoke('Viewlet.executeViewletCommand', 8, 'acceptEdit')
    events.push('command')
  }
  const command = executeCommand()
  await focusStarted.promise
  // A message round trip gives an early command response the chance to arrive.
  await expect(rendererProcessRpc.invoke('Viewlet.executeViewletCommand', 8, 'missing')).rejects.toThrow('Viewlet command not found: missing')
  focusFinished.resolve()
  await command
  expect(events).toStrictEqual(['render', 'focus', 'command'])

  await RendererProcessRegistry.dispose()
  await RendererWorker.dispose()
  await rendererProcessRpc.dispose()
})

test('does not take focus from an input that was opened while rendering', async () => {
  const { port1, port2 } = new MessageChannel()
  const focusSelector = jest.fn()
  const rendererProcessRpc = await PlainMessagePortRpcParent.create({
    commandMap: { 'Viewlet.focusSelector': focusSelector },
    messagePort: port1,
  })
  await handleMessagePort(port2, {
    'Explorer.acceptEdit'(uid: number) {
      RendererProcess.requestPostRenderFocus(uid)
      RendererProcess.requestPostRenderFocusSelector(uid, '.ListItems')
    },
  })
  const uid = 9
  const state = { ...createDefaultState(), uid }
  ExplorerStates.set(uid, state, state)
  const focus = jest.fn()
  RendererWorker.set(
    Object.assign(
      createMockRpc({
        commandMap: {
          'Main.focus': focus,
          'Viewlet.requestRender'() {
            ExplorerStates.set(uid, state, { ...state, focus: FocusId.Input })
          },
        },
      }),
      { dispose: jest.fn() },
    ),
  )

  jest.useFakeTimers()
  await rendererProcessRpc.invoke('Viewlet.executeViewletCommand', uid, 'acceptEdit')
  // Run a focus request that is scheduled for after the command has completed.
  jest.runAllTimers()
  jest.useRealTimers()
  expect(focus).not.toHaveBeenCalled()
  expect(focusSelector).not.toHaveBeenCalled()
  expect(RendererProcess.takePostRenderFocus(uid)).toBe(false)

  ExplorerStates.clear()
  await RendererProcessRegistry.dispose()
  await RendererWorker.dispose()
  await rendererProcessRpc.dispose()
})
