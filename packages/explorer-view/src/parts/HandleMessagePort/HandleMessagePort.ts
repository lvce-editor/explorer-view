import { PlainMessagePortRpc } from '@lvce-editor/rpc'
import { RendererWorker } from '@lvce-editor/rpc-registry'
import * as ApplicationRpc from '../ApplicationRpc/ApplicationRpc.ts'
import * as ExplorerStates from '../ExplorerStates/ExplorerStates.ts'
import * as RendererProcess from '../RendererProcess/RendererProcess.ts'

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
    await RendererWorker.invoke('Viewlet.requestRender', uid)
    const focusSelector = RendererProcess.takePostRenderFocusSelector(uid)
    if (focusSelector) {
      setTimeout(() => {
        // eslint-disable-next-line virtual-dom/require-uid-guard-in-deferred-callback -- best-effort post-render focus; a disposed view only makes the swallowed call fail
        void RendererProcess.invoke('Viewlet.focusSelector', uid, focusSelector).catch(() => {})
      }, 0)
    }
    if (RendererProcess.takePostRenderFocus(uid)) {
      setTimeout(() => {
        // eslint-disable-next-line virtual-dom/require-uid-guard-in-deferred-callback -- best-effort post-render focus; a disposed view only makes the swallowed call fail
        void ApplicationRpc.invokeForView(applicationId, uid, 'Main.focus').catch(() => {})
      }, 0)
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
