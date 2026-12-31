import { expect, test } from '@jest/globals'
import { RendererWorker } from '@lvce-editor/rpc-registry'
import { getSettings } from '../src/parts/GetSettings/GetSettings.ts'

const KEYS = [
  'explorer.useChevrons',
  'explorer.confirmDelete',
  'explorer.confirmPaste',
  'files.exclude',
  'explorer.gitIgnoreDecorations',
  'explorer.preserveExpandState',
  'explorer.sourceControlDecorations',
  'accessibility.enabled',
]

const mockPreferences = (values: Readonly<Record<string, unknown>> = {}): ReturnType<typeof RendererWorker.registerMockRpc> => {
  return RendererWorker.registerMockRpc({
    'Preferences.getMany'(keys: readonly string[]): unknown[] {
      return keys.map((key) => values[key])
    },
  })
}

test('getSettings - unset preferences use defaults with a single request', async () => {
  using mockRpc = mockPreferences()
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
  expect(mockRpc.invocations).toStrictEqual([['Preferences.getMany', KEYS]])
})

test('getSettings - false values are kept and files.exclude is normalized', async () => {
  using mockRpc = mockPreferences({
    'accessibility.enabled': false,
    'explorer.confirmDelete': false,
    'explorer.confirmPaste': true,
    'explorer.gitIgnoreDecorations': false,
    'explorer.preserveExpandState': false,
    'explorer.sourceControlDecorations': false,
    'explorer.useChevrons': false,
    'files.exclude': { '**/.git': true, '**/*.tmp': false },
  })
  const settings = await getSettings()
  expect(settings).toStrictEqual({
    accessibilityEnabled: false,
    confirmDelete: false,
    confirmPaste: false,
    excluded: ['**/.git'],
    gitIgnoreDecorations: false,
    preserveExpandState: false,
    sourceControlDecorations: false,
    useChevrons: false,
  })
  expect(mockRpc.invocations).toStrictEqual([['Preferences.getMany', KEYS]])
})

test('getSettings - confirmDelete false', async () => {
  using mockRpc = mockPreferences({ 'explorer.confirmDelete': false })
  const settings = await getSettings()
  expect(settings.confirmDelete).toBe(false)
  expect(mockRpc.invocations).toStrictEqual([['Preferences.getMany', KEYS]])
})
