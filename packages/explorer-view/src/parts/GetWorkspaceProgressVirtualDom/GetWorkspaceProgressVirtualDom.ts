import { text } from '@lvce-editor/virtual-dom-worker'
import type { VirtualDomNode } from '../VirtualDomNode/VirtualDomNode.ts'
import * as AriaRoles from '../AriaRoles/AriaRoles.ts'
import * as ClassNames from '../ClassNames/ClassNames.ts'
import * as MergeClassNames from '../MergeClassNames/MergeClassNames.ts'
import * as VirtualDomElements from '../VirtualDomElements/VirtualDomElements.ts'

const explorerClassName = MergeClassNames.mergeClassNames(ClassNames.Viewlet, ClassNames.Explorer)

const getParentNode = (accessibilityEnabled: boolean): VirtualDomNode => {
  return {
    childCount: 1,
    className: explorerClassName,
    role: accessibilityEnabled ? AriaRoles.None : undefined,
    type: VirtualDomElements.Div,
  }
}

const getMessageNode = (accessibilityEnabled: boolean): VirtualDomNode => {
  return {
    childCount: 1,
    className: ClassNames.WelcomeMessage,
    role: accessibilityEnabled ? AriaRoles.Status : undefined,
    type: VirtualDomElements.P,
  }
}

export const getWorkspaceProgressVirtualDom = (message: string, accessibilityEnabled = true): readonly VirtualDomNode[] => {
  return [getParentNode(accessibilityEnabled), getMessageNode(accessibilityEnabled), text(message)]
}
