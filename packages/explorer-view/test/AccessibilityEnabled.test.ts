import { expect, test } from '@jest/globals'
import { RendererWorker } from '@lvce-editor/rpc-registry'
import type { ViewletAction } from '../src/parts/ViewletAction/ViewletAction.ts'
import type { VirtualDomNode } from '../src/parts/VirtualDomNode/VirtualDomNode.ts'
import type { VisibleExplorerItem } from '../src/parts/VisibleExplorerItem/VisibleExplorerItem.ts'
import * as ActionType from '../src/parts/ActionType/ActionType.ts'
import * as AriaRoles from '../src/parts/AriaRoles/AriaRoles.ts'
import { getActionsVirtualDom } from '../src/parts/GetActionsVirtualDom/GetActionsVirtualDom.ts'
import { getExplorerItemVirtualDom } from '../src/parts/GetExplorerItemVirtualDom/GetExplorerItemVirtualDom.ts'
import { getExplorerVirtualDom } from '../src/parts/GetExplorerVirtualDom/GetExplorerVirtualDom.ts'
import { getFileIconVirtualDom } from '../src/parts/GetFileIconVirtualDom/GetFileIconVirtualDom.ts'
import { getIconVirtualDom } from '../src/parts/GetIconVirtualDom/GetIconVirtualDom.ts'
import { getInputDom } from '../src/parts/GetInputDom/GetInputDom.ts'
import { getListItemsVirtualDom } from '../src/parts/GetListItemsVirtualDom/GetListItemsVirtualDom.ts'
import { getLoadErrorVirtualDom } from '../src/parts/GetLoadErrorVirtualDom/GetLoadErrorVirtualDom.ts'
import { getSettings } from '../src/parts/GetSettings/GetSettings.ts'
import { getWorkspaceProgressVirtualDom } from '../src/parts/GetWorkspaceProgressVirtualDom/GetWorkspaceProgressVirtualDom.ts'
import * as VirtualDomElements from '../src/parts/VirtualDomElements/VirtualDomElements.ts'

// getSettings reads its preferences with one Preferences.getMany request; answer it through the Preferences.get handler.
const withPreferencesGetMany = <T extends Readonly<Record<string, (...args: any[]) => unknown>>>(
  commands: T,
): T & { readonly 'Preferences.getMany': (keys: readonly string[]) => unknown[] } => ({
  ...commands,
  'Preferences.getMany'(keys: readonly string[]): unknown[] {
    const get = commands['Preferences.get']
    return keys.map((key) => (get ? get(key) : undefined))
  },
})

const createItem = (overrides: Partial<VisibleExplorerItem> = {}): VisibleExplorerItem => {
  return {
    ariaExpanded: 'true',
    chevron: 1,
    className: 'TreeItem',
    depth: 1,
    hasEditingError: false,
    icon: 'file',
    id: 'TreeItemActive',
    index: 0,
    isCut: false,
    isEditing: false,
    isIgnored: false,
    name: 'test.txt',
    posInSet: 1,
    selected: true,
    setSize: 2,
    uri: '/test.txt',
    ...overrides,
  }
}

// A node carries an aria or role value when the key is set to something other than undefined.
const hasAriaOrRole = (node: VirtualDomNode): boolean => {
  return Object.entries(node).some(([key, value]) => (key === 'role' || key.startsWith('aria')) && value !== undefined)
}

const hasAnyAriaOrRole = (nodes: readonly VirtualDomNode[]): boolean => {
  return nodes.some(hasAriaOrRole)
}

test('getSettings - accessibility.enabled false disables it', async () => {
  using mockRpc = RendererWorker.registerMockRpc(
    withPreferencesGetMany({
      'Preferences.get'(settingName: string): unknown {
        if (settingName === 'accessibility.enabled') {
          return false
        }
        return undefined
      },
    }),
  )
  const settings = await getSettings()
  expect(settings.accessibilityEnabled).toBe(false)
  expect(mockRpc.invocations).toContainEqual([
    'Preferences.getMany',
    [
      'explorer.useChevrons',
      'explorer.confirmDelete',
      'explorer.confirmPaste',
      'files.exclude',
      'explorer.gitIgnoreDecorations',
      'explorer.preserveExpandState',
      'explorer.sourceControlDecorations',
      'accessibility.enabled',
    ],
  ])
})

test('getSettings - non-boolean accessibility.enabled keeps it enabled', async () => {
  using mockRpc = RendererWorker.registerMockRpc(
    withPreferencesGetMany({
      'Preferences.get'(settingName: string): unknown {
        if (settingName === 'accessibility.enabled') {
          return 'false'
        }
        return undefined
      },
    }),
  )
  const settings = await getSettings()
  expect(settings.accessibilityEnabled).toBe(true)
  expect(mockRpc.invocations).toContainEqual([
    'Preferences.getMany',
    [
      'explorer.useChevrons',
      'explorer.confirmDelete',
      'explorer.confirmPaste',
      'files.exclude',
      'explorer.gitIgnoreDecorations',
      'explorer.preserveExpandState',
      'explorer.sourceControlDecorations',
      'accessibility.enabled',
    ],
  ])
})

test('getExplorerItemVirtualDom - disabled sets aria and role to undefined and keeps identity and events', () => {
  const dom = getExplorerItemVirtualDom(createItem(), 0, false)
  expect(dom[0]).toMatchObject({
    childCount: 3,
    className: 'TreeItem',
    'data-index': 0,
    draggable: true,
    id: 'TreeItemActive',
    title: '/test.txt',
    type: VirtualDomElements.Div,
  })
  expect(dom[0].role).toBeUndefined()
  expect(dom[0].ariaLabel).toBeUndefined()
  expect(dom[0].ariaSelected).toBeUndefined()
  expect(hasAnyAriaOrRole(dom)).toBe(false)
})

test('getExplorerItemVirtualDom - enabled keeps tree item aria properties', () => {
  const dom = getExplorerItemVirtualDom(createItem(), 0, true)
  expect(dom[0].role).toBe(AriaRoles.TreeItem)
  expect(dom[0].ariaSelected).toBe('true')
  expect(dom[0].ariaLevel).toBe(1)
})

test('getListItemsVirtualDom - disabled clears tree and active descendant aria', () => {
  const dom = getListItemsVirtualDom([createItem()], 0, true, [], 0, false, false)
  expect(dom[0].role).toBeUndefined()
  expect(dom[0].ariaLabel).toBeUndefined()
  expect(dom[0].ariaActiveDescendant).toBeUndefined()
  expect(dom[0].tabIndex).toBe(0)
  expect(hasAnyAriaOrRole(dom)).toBe(false)
})

test('getExplorerVirtualDom - disabled leaves no aria or role, including the editing input and error', () => {
  const editingItem = createItem({ hasEditingError: true, isEditing: true })
  const dom = getExplorerVirtualDom([createItem(), editingItem], 0, '/root', true, true, [], 100, 40, 'Error', '', false, 0, '', false, false)
  expect(dom.length).toBeGreaterThan(3)
  expect(hasAnyAriaOrRole(dom)).toBe(false)
  const input = dom.find((node) => node.id === 'ExplorerInput')
  expect(input).toBeDefined()
  expect(input?.ariaLabel).toBeUndefined()
})

test('getExplorerVirtualDom - enabled keeps explorer aria output', () => {
  const dom = getExplorerVirtualDom([createItem()], 0, '/root', true, true, [], 100, 40, '', '', false, 0, '', false, true)
  expect(dom[0].role).toBe(AriaRoles.None)
  expect(dom[1].role).toBe(AriaRoles.Tree)
})

test('getInputDom - disabled clears the input aria label', () => {
  const [input] = getInputDom(true, false, 1, false)
  expect(input.ariaLabel).toBeUndefined()
  expect(input.id).toBe('ExplorerInput')
})

test('getActionsVirtualDom - disabled clears toolbar role and icon roles', () => {
  const action: ViewletAction = { command: 'test.command', icon: 'test-icon', id: 'test-button', type: ActionType.Button }
  const dom = getActionsVirtualDom([action], false)
  expect(dom[0].role).toBeUndefined()
  expect(hasAnyAriaOrRole(dom)).toBe(false)
  expect(getActionsVirtualDom([action], true)[0].role).toBe(AriaRoles.ToolBar)
})

test('icon virtual dom - disabled clears role', () => {
  expect(getIconVirtualDom('File', VirtualDomElements.Div, false).role).toBeUndefined()
  expect(getFileIconVirtualDom('/icons/file.svg', false).role).toBeUndefined()
  expect(getIconVirtualDom('File').role).toBe(AriaRoles.None)
})

test('getLoadErrorVirtualDom - disabled clears parent role', () => {
  const dom = getLoadErrorVirtualDom('Failed', false, false, false)
  expect(dom[0].role).toBeUndefined()
  expect(hasAnyAriaOrRole(dom)).toBe(false)
})

test('getWorkspaceProgressVirtualDom - disabled clears status role', () => {
  const dom = getWorkspaceProgressVirtualDom('Loading', false)
  expect(hasAnyAriaOrRole(dom)).toBe(false)
  expect(getWorkspaceProgressVirtualDom('Loading')[1].role).toBe(AriaRoles.Status)
})
