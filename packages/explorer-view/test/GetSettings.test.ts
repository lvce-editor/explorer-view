import { expect, test } from '@jest/globals'
import { RendererWorker } from '@lvce-editor/rpc-registry'
import { getSettings } from '../src/parts/GetSettings/GetSettings.ts'

test('getSettings - useChevrons true', async () => {
  using mockRpc = RendererWorker.registerMockRpc({
    'Preferences.get'() {
      return undefined
    },
  })
  const settings = await getSettings()
  expect(settings).toStrictEqual({
    accessibilityEnabled: true,
    confirmDelete: true,
    confirmPaste: false,
    excluded: [],
    gitIgnoreDecorations: true,
    preserveExpandState: true,
    sourceControlDecorations: true,
    useChevrons: true,
  })
  expect(mockRpc.invocations).toStrictEqual([
    ['Preferences.get', 'explorer.useChevrons'],
    ['Preferences.get', 'explorer.confirmDelete'],
    ['Preferences.get', 'explorer.confirmPaste'],
    ['Preferences.get', 'files.exclude'],
    ['Preferences.get', 'explorer.gitIgnoreDecorations'],
    ['Preferences.get', 'explorer.preserveExpandState'],
    ['Preferences.get', 'explorer.sourceControlDecorations'],
    ['Preferences.get', 'accessibility.enabled'],
  ])
})

test('getSettings - useChevrons false', async () => {
  using mockRpc = RendererWorker.registerMockRpc({
    'Preferences.get'(settingName: string): unknown {
      if (settingName === 'explorer.useChevrons') {
        return false
      }
      if (settingName === 'explorer.confirmDelete') {
        return true
      }
      if (['explorer.sourceControlDecorations', 'explorer.gitIgnoreDecorations', 'explorer.preserveExpandState'].includes(settingName)) {
        return false
      }
      if (settingName === 'files.exclude') {
        return { '**/.git': true, '**/*.tmp': false }
      }
      return undefined
    },
  })
  const settings = await getSettings()
  expect(settings).toStrictEqual({
    accessibilityEnabled: true,
    confirmDelete: true,
    confirmPaste: false,
    excluded: ['**/.git'],
    gitIgnoreDecorations: false,
    preserveExpandState: false,
    sourceControlDecorations: false,
    useChevrons: false,
  })
  expect(mockRpc.invocations).toStrictEqual([
    ['Preferences.get', 'explorer.useChevrons'],
    ['Preferences.get', 'explorer.confirmDelete'],
    ['Preferences.get', 'explorer.confirmPaste'],
    ['Preferences.get', 'files.exclude'],
    ['Preferences.get', 'explorer.gitIgnoreDecorations'],
    ['Preferences.get', 'explorer.preserveExpandState'],
    ['Preferences.get', 'explorer.sourceControlDecorations'],
    ['Preferences.get', 'accessibility.enabled'],
  ])
})

test('getSettings - useChevrons undefined', async () => {
  using mockRpc = RendererWorker.registerMockRpc({
    'Preferences.get'() {
      return undefined
    },
  })
  const settings = await getSettings()
  expect(settings).toStrictEqual({
    accessibilityEnabled: true,
    confirmDelete: true,
    confirmPaste: false,
    excluded: [],
    gitIgnoreDecorations: true,
    preserveExpandState: true,
    sourceControlDecorations: true,
    useChevrons: true,
  })
  expect(mockRpc.invocations).toStrictEqual([
    ['Preferences.get', 'explorer.useChevrons'],
    ['Preferences.get', 'explorer.confirmDelete'],
    ['Preferences.get', 'explorer.confirmPaste'],
    ['Preferences.get', 'files.exclude'],
    ['Preferences.get', 'explorer.gitIgnoreDecorations'],
    ['Preferences.get', 'explorer.preserveExpandState'],
    ['Preferences.get', 'explorer.sourceControlDecorations'],
    ['Preferences.get', 'accessibility.enabled'],
  ])
})

test('getSettings - confirmDelete false', async () => {
  using mockRpc = RendererWorker.registerMockRpc({
    'Preferences.get'(settingName: string): unknown {
      if (settingName === 'explorer.confirmDelete') {
        return false
      }
      return undefined
    },
  })
  const settings = await getSettings()
  expect(settings.confirmDelete).toBe(false)
  expect(mockRpc.invocations).toStrictEqual([
    ['Preferences.get', 'explorer.useChevrons'],
    ['Preferences.get', 'explorer.confirmDelete'],
    ['Preferences.get', 'explorer.confirmPaste'],
    ['Preferences.get', 'files.exclude'],
    ['Preferences.get', 'explorer.gitIgnoreDecorations'],
    ['Preferences.get', 'explorer.preserveExpandState'],
    ['Preferences.get', 'explorer.sourceControlDecorations'],
    ['Preferences.get', 'accessibility.enabled'],
  ])
})
