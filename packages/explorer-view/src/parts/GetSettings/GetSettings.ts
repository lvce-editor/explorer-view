import { RendererWorker } from '@lvce-editor/rpc-registry'
import type { Settings } from '../Settings/Settings.ts'
import { getExcluded } from '../GetExcluded/GetExcluded.ts'

export const getSettings = async (): Promise<Settings> => {
  // TODO don't return false always
  const values: readonly unknown[] = await RendererWorker.invoke('Preferences.getMany', [
    'explorer.useChevrons',
    'explorer.confirmDelete',
    'explorer.confirmPaste',
    'files.exclude',
    'explorer.gitIgnoreDecorations',
    'explorer.preserveExpandState',
    'explorer.sourceControlDecorations',
    'accessibility.enabled',
  ])
  const [
    useChevronsRaw,
    confirmDeleteRaw,
    confirmPasteRaw,
    excludedRaw,
    gitIgnoreDecorationsRaw,
    preserveExpandStateRaw,
    sourceControlDecorationsRaw,
    accessibilityEnabledRaw,
  ] = values
  const useChevrons = useChevronsRaw === false ? false : true
  const confirmDelete = confirmDeleteRaw === false ? false : true
  const confirmPaste = confirmPasteRaw === false ? false : false
  const excluded = getExcluded(excludedRaw)
  const gitIgnoreDecorations = gitIgnoreDecorationsRaw === false ? false : true
  const preserveExpandState = preserveExpandStateRaw === false ? false : true
  const sourceControlDecorations = sourceControlDecorationsRaw === false ? false : true
  const accessibilityEnabled = accessibilityEnabledRaw === false ? false : true
  return {
    accessibilityEnabled,
    confirmDelete,
    confirmPaste,
    excluded,
    gitIgnoreDecorations,
    preserveExpandState,
    sourceControlDecorations,
    useChevrons,
  }
}
