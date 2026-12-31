import { PlainMessagePortRpc } from '@lvce-editor/rpc'
import { RendererWorker } from '@lvce-editor/rpc-registry'
import * as ApplicationRpc from '../ApplicationRpc/ApplicationRpc.ts'
import * as ExplorerStates from '../ExplorerStates/ExplorerStates.ts'
import * as FocusId from '../FocusId/FocusId.ts'
import * as RendererProcess from '../RendererProcess/RendererProcess.ts'

const isInputFocused = (uid: number): boolean => {
  return ExplorerStates.get(uid)?.newState.focus === FocusId.Input
}

const ignoreError = async (promise: Promise<unknown>): Promise<void> => {
  try {
    await promise
  } catch {
    // Moving focus is best effort, for example when the view has been disposed
  }
}

export const handleMessagePort = async (
  port: MessagePort,
  viewletCommandMap: Readonly<Record<string, (...args: readonly any[]) => unknown>>,
  setAsRendererProcess = true,
): Promise<void> => {
  const executeViewletCommand = async (uid: number, command: string, ...args: readonly any[]): Promise<void> => {
    const fn = viewletCommandMap[`Explorer.${command}`]
    if (typeof fn !== 'function') {
      throw new TypeError(`Viewlet command not found: ${command}`)
    }
    const applicationId = ExplorerStates.get(uid)?.newState.applicationId
    await fn(uid, ...args)
    const focusSelector = RendererProcess.takePostRenderFocusSelector(uid)
    const focusEditor = RendererProcess.takePostRenderFocus(uid)
    await RendererWorker.invoke('Viewlet.requestRender', uid)
    // The command completes only after focus has moved, so that a late focus cannot take it from an input opened by the next command.
    if (focusSelector && !isInputFocused(uid)) {
      await ignoreError(RendererProcess.invoke('Viewlet.focusSelector', uid, focusSelector))
    }
    if (focusEditor && !isInputFocused(uid)) {
      await ignoreError(ApplicationRpc.invokeForView(applicationId, uid, 'Main.focus'))
    }
  }

  const rpc = await PlainMessagePortRpc.create({
    commandMap: {
      'Viewlet.executeViewletCommand': executeViewletCommand,
    },
    messagePort: port,
  })
  if (setAsRendererProcess) {
    RendererProcess.set(rpc)
  }
}
