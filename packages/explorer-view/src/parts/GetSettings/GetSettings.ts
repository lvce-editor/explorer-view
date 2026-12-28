import { RendererWorker } from '@lvce-editor/rpc-registry'
import type { Settings } from '../Settings/Settings.ts'
import { getExcluded } from '../GetExcluded/GetExcluded.ts'

export const getSettings = async (): Promise<Settings> => {
  // TODO don't return false always
  // TODO get all settings at once
  const useChevronsRaw = await RendererWorker.getPreference('explorer.useChevrons')
  const useChevrons = useChevronsRaw === false ? false : true
  const confirmDeleteRaw = await RendererWorker.getPreference('explorer.confirmDelete')
  const confirmDelete = confirmDeleteRaw === false ? false : true
  const confirmPasteRaw = await RendererWorker.getPreference('explorer.confirmPaste')
  const confirmPaste = confirmPasteRaw === false ? false : false
  const excludedRaw = await RendererWorker.getPreference('files.exclude')
  const excluded = getExcluded(excludedRaw)
  const gitIgnoreDecorationsRaw = await RendererWorker.getPreference('explorer.gitIgnoreDecorations')
  const gitIgnoreDecorations = gitIgnoreDecorationsRaw === false ? false : true
  const preserveExpandStateRaw = await RendererWorker.getPreference('explorer.preserveExpandState')
  const preserveExpandState = preserveExpandStateRaw === false ? false : true
  const sourceControlDecorationsRaw = await RendererWorker.getPreference('explorer.sourceControlDecorations')
  const sourceControlDecorations = sourceControlDecorationsRaw === false ? false : true
  const accessibilityEnabledRaw = await RendererWorker.getPreference('accessibility.enabled')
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
