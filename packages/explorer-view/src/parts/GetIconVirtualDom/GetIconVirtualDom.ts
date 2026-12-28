import type { VirtualDomNode } from '../VirtualDomNode/VirtualDomNode.ts'
import * as AriaRoles from '../AriaRoles/AriaRoles.ts'
import * as MergeClassNames from '../MergeClassNames/MergeClassNames.ts'
import * as VirtualDomElements from '../VirtualDomElements/VirtualDomElements.ts'

export const getIconVirtualDom = (icon: string, type = VirtualDomElements.Div, accessibilityEnabled = true): VirtualDomNode => {
  return {
    childCount: 0,
    className: MergeClassNames.mergeClassNames('MaskIcon', `MaskIcon${icon}`),
    role: accessibilityEnabled ? AriaRoles.None : undefined,
    type,
  }
}
