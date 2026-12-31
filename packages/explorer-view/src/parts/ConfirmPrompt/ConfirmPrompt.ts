import { DialogWorker, RendererWorker } from '@lvce-editor/rpc-registry'

const missingDialogWorkerRelay = 'Command "SendMessagePortToExtensionHostWorker.sendMessagePortToDialogWorker" not found'

const state = {
  isTest: false,
  lastClosed: -Infinity,
  open: 0,
}

export const setIsTest = (value: boolean): void => {
  state.isTest = value
}

/**
Whether a prompt is open or was open recently, so that the time to answer it is not mistaken for a slow file system.
*/
export const wasOpenWithin = (duration: number): boolean => {
  const { lastClosed, open } = state
  return open > 0 || performance.now() - lastClosed < duration
}

const showPrompt = async (message: string): Promise<boolean> => {
  const { isTest } = state
  if (isTest) {
    return RendererWorker.confirm(message)
  }
  try {
    return await DialogWorker.invoke('ConfirmPrompt.prompt', message, undefined)
  } catch (error) {
    if (!String(error).includes(missingDialogWorkerRelay)) {
      throw error
    }
    return RendererWorker.confirm(message)
  }
}

export const confirm = async (message: string): Promise<boolean> => {
  state.open++
  try {
    return await showPrompt(message)
  } finally {
    state.open--
    state.lastClosed = performance.now()
  }
}
