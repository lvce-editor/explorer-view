import type { ExplorerItem } from '../ExplorerItem/ExplorerItem.ts'
import type { FileDecoration } from '../FileDecoration/FileDecoration.ts'
import type { FileIconCache } from '../FileIconCache/FileIconCache.ts'
import type { RawDirent } from '../RawDirent/RawDirent.ts'
import type { VisibleExplorerItem } from '../VisibleExplorerItem/VisibleExplorerItem.ts'

export interface ExplorerState {
  readonly accessibilityEnabled: boolean
  readonly applicationId?: string
  readonly assetDir: string
  readonly chevronSpace: number
  readonly compareSourceUri: string
  readonly confirmDelete: boolean
  readonly confirmPaste: boolean
  readonly cutItems: readonly string[]
  readonly decorations: readonly FileDecoration[]
  readonly defaultPaddingLeft: number
  readonly deltaY: number
  readonly directoryPreload?:
    | {
        readonly applicationId?: string | undefined
        dirents: readonly RawDirent[] | undefined
        promise: Promise<void>
        readonly root: string
        readonly uri: string
      }
    | undefined
  readonly dropTargets: readonly number[]
  readonly editingErrorMessage: string
  readonly editingIcon: string
  readonly editingIndex: number
  readonly editingSelectionEnd: number
  readonly editingSelectionStart: number
  readonly editingSessionId: number
  readonly editingType: number
  readonly editingValue: string
  readonly errorCode: string
  readonly errorMessage: string
  readonly errorMessageLeft: number
  readonly errorMessageTop: number
  readonly errorMessageWidth: number
  readonly excluded: readonly string[]
  readonly expandedPaths: readonly string[]
  readonly fileIconCache: FileIconCache
  readonly fileIconWidth: number
  readonly finalDeltaY: number
  readonly focus: number
  readonly focused: boolean
  readonly focusedIndex: number
  readonly focusWord: string
  readonly focusWordTimeout: number
  readonly gitIgnoreCache: Readonly<Record<string, boolean>>
  readonly gitIgnoreDecorations: boolean
  readonly gitIgnoreGeneration: number
  readonly handleOffset: number
  readonly hasError: boolean
  readonly height: number
  readonly hoverIndex: number
  readonly icons: readonly string[]
  readonly indent: number
  readonly initial: boolean
  readonly inputSource: number
  readonly isContextMenuOpen: boolean
  readonly isPointerDown: boolean
  readonly isReadonly: boolean
  readonly itemHeight: number
  readonly items: readonly ExplorerItem[]
  readonly maxIndent: number
  readonly maxLineY: number
  readonly minLineY: number
  readonly movingUris: readonly string[]
  readonly nativeDragUris: readonly string[]
  readonly padding: number
  readonly parentUid: number
  readonly pasteShouldMove: boolean
  readonly pathSeparator: string
  readonly platform: number
  readonly pointerDownIndex: number
  readonly preserveExpandState: boolean
  readonly root: string
  readonly scrollBarActive: boolean
  readonly scrollBarHeight: number
  readonly sourceControlDecorations: boolean
  readonly sourceControlIgnoredUris: readonly string[]
  readonly uid: number
  readonly useChevrons: boolean
  readonly version: number
  readonly visibleExplorerItems: readonly VisibleExplorerItem[]
  readonly width: number
  readonly workspaceProgressMessage: string
  readonly x: number
  readonly y: number
}
