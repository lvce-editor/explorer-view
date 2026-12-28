export interface Settings {
  readonly accessibilityEnabled: boolean
  readonly confirmDelete: boolean
  readonly confirmPaste: boolean
  readonly excluded: readonly string[]
  readonly gitIgnoreDecorations: boolean
  readonly preserveExpandState: boolean
  readonly sourceControlDecorations: boolean
  readonly useChevrons: boolean
}
