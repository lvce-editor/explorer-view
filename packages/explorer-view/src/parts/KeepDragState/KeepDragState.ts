import type { ExplorerState } from '../ExplorerState/ExplorerState.ts'

/**
A command that is not queued, for example a workspace refresh, can finish after
a drag has started, moved on or ended. Its result must not bring back the drag
state from when it started, unless the command changed that state itself.
*/
export const keepDragState = (startState: ExplorerState, commandState: ExplorerState, currentState: ExplorerState): ExplorerState => {
  if (startState === currentState) {
    return commandState
  }
  const pick = <K extends keyof ExplorerState>(key: K): ExplorerState[K] => {
    return commandState[key] === startState[key] ? currentState[key] : commandState[key]
  }
  return {
    ...commandState,
    dropTargets: pick('dropTargets'),
    isPointerDown: pick('isPointerDown'),
    movingUris: pick('movingUris'),
    nativeDragUris: pick('nativeDragUris'),
    pointerDownIndex: pick('pointerDownIndex'),
  }
}
