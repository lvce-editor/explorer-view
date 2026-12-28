import type { VirtualDomNode } from '../VirtualDomNode/VirtualDomNode.ts'
import type { VisibleExplorerItem } from '../VisibleExplorerItem/VisibleExplorerItem.ts'
import * as AriaRoles from '../AriaRoles/AriaRoles.ts'
import * as ClassNames from '../ClassNames/ClassNames.ts'
import * as DomEventListenerFunctions from '../DomEventListenerFunctions/DomEventListenerFunctions.ts'
import { dropTargetFull } from '../DropTargetFull/DropTargetFull.ts'
import * as ExplorerStrings from '../ExplorerStrings/ExplorerStrings.ts'
import * as GetExplorerItemVirtualDom from '../GetExplorerItemVirtualDom/GetExplorerItemVirtualDom.ts'
import * as MergeClassNames from '../MergeClassNames/MergeClassNames.ts'
import * as TabIndex from '../TabIndex/TabIndex.ts'
import * as VirtualDomElements from '../VirtualDomElements/VirtualDomElements.ts'

const getActiveDescendant = (focusedIndex: number): string | undefined => {
  if (focusedIndex >= 0) {
    return 'TreeItemActive'
  }
  return undefined
}

const getClassName = (focused: boolean, focusedIndex: number, dropTarget: readonly number[]): string => {
  const extraClass1 = focused && focusedIndex === -1 ? ClassNames.FocusOutline : ClassNames.Empty
  const extraClass2 = dropTarget === dropTargetFull ? ClassNames.ExplorerDropTarget : ClassNames.Empty
  const className = MergeClassNames.mergeClassNames(ClassNames.ListItems, extraClass1, extraClass2)
  return className
}

export const getListItemsVirtualDom = (
  visibleItems: readonly VisibleExplorerItem[],
  focusedIndex: number,
  focused: boolean,
  dropTargets: readonly number[],
  editingSessionId = 0,
  nativeDrag = false,
  accessibilityEnabled = true,
): readonly VirtualDomNode[] => {
  const dom: readonly VirtualDomNode[] = [
    {
      ariaActiveDescendant: accessibilityEnabled ? getActiveDescendant(focusedIndex) : undefined,
      ariaLabel: accessibilityEnabled ? ExplorerStrings.filesExplorer() : undefined,
      childCount: visibleItems.length,
      className: getClassName(focused, focusedIndex, dropTargets),
      onBlur: DomEventListenerFunctions.HandleListBlur,
      onClick: DomEventListenerFunctions.HandleClick,
      onContextMenu: DomEventListenerFunctions.HandleContextMenu,
      onDblClick: DomEventListenerFunctions.HandleDoubleClick,
      onDragEnd: DomEventListenerFunctions.HandleDragEnd,
      onDragLeave: DomEventListenerFunctions.HandleDragLeave,
      onDragOver: DomEventListenerFunctions.HandleDragOver,
      onDragStart: nativeDrag ? DomEventListenerFunctions.HandleNativeDragStart : DomEventListenerFunctions.HandleDragStart,
      onDrop: DomEventListenerFunctions.HandleDrop,
      onFocus: DomEventListenerFunctions.HandleListFocus,
      onPaste: DomEventListenerFunctions.HandleNativePaste,
      onPointerDown: DomEventListenerFunctions.HandlePointerDown,
      onPointerUp: DomEventListenerFunctions.HandlePointerUp,
      onWheel: DomEventListenerFunctions.HandleWheel,
      role: accessibilityEnabled ? AriaRoles.Tree : undefined,
      tabIndex: TabIndex.Focusable,
      type: VirtualDomElements.Div,
      // onKeyDown: DomEventListenerFunctions.HandleListKeyDown,
    },
    ...visibleItems.flatMap((item, index) => {
      const visibleItem =
        index === 0 ? { ...item, className: MergeClassNames.mergeClassNames(item.className, ClassNames.ExplorerFirstTreeItem) } : item
      return GetExplorerItemVirtualDom.getExplorerItemVirtualDom(visibleItem, editingSessionId, accessibilityEnabled)
    }),
  ]
  return dom
}
