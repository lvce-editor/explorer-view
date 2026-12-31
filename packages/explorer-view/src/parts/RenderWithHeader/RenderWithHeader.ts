import type { ExplorerState } from '../ExplorerState/ExplorerState.ts'
import type { VirtualDomNode } from '../VirtualDomNode/VirtualDomNode.ts'
import * as ApplyRender from '../ApplyRender/ApplyRender.ts'
import * as Diff from '../Diff/Diff.ts'
import * as ExplorerStates from '../ExplorerStates/ExplorerStates.ts'
import * as FilterUnchangedCss from '../FilterUnchangedCss/FilterUnchangedCss.ts'
import * as GetActions from '../GetActions/GetActions.ts'
import * as GetActionsVirtualDom from '../GetActionsVirtualDom/GetActionsVirtualDom.ts'
import * as GetTitle from '../GetTitle/GetTitle.ts'
import * as QueueRenderCommands from '../QueueRenderCommands/QueueRenderCommands.ts'

export interface RenderWithHeaderResult {
  // Present only when the title differs from the last one sent for this explorer.
  readonly actionsDom?: readonly VirtualDomNode[] | undefined
  // False when nothing was rendered and the title and actions are unchanged.
  // Can be true without commands, because updates of a mounted explorer are applied directly by the renderer process.
  readonly changed: boolean
  readonly commands: readonly any[]
  // Present only when the actions differ from the last ones sent for this explorer.
  readonly title?: string | undefined
}

const DefaultTitle = 'Explorer'

const getSafeTitle = (state: ExplorerState): string => {
  try {
    return GetTitle.getTitle(state)
  } catch {
    return DefaultTitle
  }
}

// Reads the explorer state once, then computes the render commands, title and actions from that same scheduled state.
export const renderWithHeader = async (uid: number): Promise<RenderWithHeaderResult> => {
  const { newState, oldState, scheduledState } = ExplorerStates.get(uid)
  const diffResult = Diff.diff(oldState, scheduledState)
  ExplorerStates.set(uid, scheduledState, newState, scheduledState)
  const appliedCommands = ApplyRender.applyRender(oldState, scheduledState, diffResult)
  const commands = FilterUnchangedCss.filterUnchangedCss(uid, appliedCommands, oldState.initial)
  const title = getSafeTitle(scheduledState)
  const actionsDom = GetActionsVirtualDom.getActionsVirtualDom(
    GetActions.getActions(scheduledState.root, scheduledState.isReadonly),
    scheduledState.accessibilityEnabled,
  )
  const actionsKey = JSON.stringify(actionsDom)
  const previous = ExplorerStates.getRenderedHeader(uid)
  const isTitleChanged = previous?.title !== title
  const isActionsChanged = previous?.actionsKey !== actionsKey
  // Record the header before awaiting so a later call compares against what this call sent.
  ExplorerStates.setRenderedHeader(uid, { actionsKey, title })
  let queuedCommands: readonly any[]
  try {
    queuedCommands = await QueueRenderCommands.queueRenderCommands(uid, commands, oldState.initial)
  } catch (error) {
    // The renderer did not receive the header, so the next call must send it again.
    ExplorerStates.clearRenderedHeader(uid)
    throw error
  }
  return {
    actionsDom: isActionsChanged ? actionsDom : undefined,
    changed: commands.length > 0 || isTitleChanged || isActionsChanged,
    commands: queuedCommands,
    title: isTitleChanged ? title : undefined,
  }
}
