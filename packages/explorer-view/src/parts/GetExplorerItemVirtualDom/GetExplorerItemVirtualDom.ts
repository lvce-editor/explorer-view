import type { VirtualDomNode } from '../VirtualDomNode/VirtualDomNode.ts'
import type { VisibleExplorerItem } from '../VisibleExplorerItem/VisibleExplorerItem.ts'
import * as AriaRoles from '../AriaRoles/AriaRoles.ts'
import * as ClassNames from '../ClassNames/ClassNames.ts'
import * as GetChevronVirtualDom from '../GetChevronVirtualDom/GetChevronVirtualDom.ts'
import * as GetFileIconVirtualDom from '../GetFileIconVirtualDom/GetFileIconVirtualDom.ts'
import * as GetInputDom from '../GetInputDom/GetInputDom.ts'
import * as GetLabelDom from '../GetLabelDom/GetLabelDom.ts'
import * as VirtualDomElements from '../VirtualDomElements/VirtualDomElements.ts'

const getTitle = (path: string): string => {
  if (path.startsWith('file://')) {
    return path.slice('file://'.length)
  }
  return path
}

export const getExplorerItemVirtualDom = (
  item: VisibleExplorerItem,
  editingSessionId = 0,
  accessibilityEnabled = true,
): readonly VirtualDomNode[] => {
  const {
    ariaExpanded,
    chevron,
    className,
    depth,
    hasEditingError,
    icon,
    id,
    index,
    isCut,
    isEditing,
    isIgnored,
    name,
    posInSet,
    selected,
    setSize,
    uri,
  } = item
  const chevronDom = GetChevronVirtualDom.getChevronVirtualDom(chevron)
  const fileIconDom = icon ? [GetFileIconVirtualDom.getFileIconVirtualDom(icon, accessibilityEnabled)] : []
  // Aria values are set to undefined when accessibility is disabled, so the renderer removes any attribute it already rendered.
  return [
    {
      ariaExpanded: accessibilityEnabled ? ariaExpanded : undefined,
      ariaLabel: accessibilityEnabled ? name : undefined,
      ariaLevel: accessibilityEnabled ? depth : undefined,
      ariaPosInSet: accessibilityEnabled ? posInSet : undefined,
      ariaSelected: accessibilityEnabled && selected ? 'true' : undefined,
      ariaSetSize: accessibilityEnabled ? setSize : undefined,
      childCount: 2 + chevronDom.length,
      className,
      'data-index': index,
      draggable: true,
      id,
      role: accessibilityEnabled ? AriaRoles.TreeItem : undefined,
      title: getTitle(uri),
      type: VirtualDomElements.Div,
    },
    ...chevronDom,
    {
      childCount: fileIconDom.length,
      className: ClassNames.FileIconSlot,
      type: VirtualDomElements.Div,
    },
    ...fileIconDom,
    ...GetInputDom.getInputDom(isEditing, hasEditingError, editingSessionId, accessibilityEnabled),
    ...GetLabelDom.getLabelDom(isEditing, name, isCut || isIgnored),
  ]
}
