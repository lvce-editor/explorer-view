import { expect, test } from '@jest/globals'
import { WhenExpression } from '@lvce-editor/constants'
import { KeyCode, KeyModifier } from '@lvce-editor/virtual-dom-worker'
import { getKeyBindings } from '../src/parts/GetKeyBindings/GetKeyBindings.ts'

test('getKeyBindings', () => {
  const keyBindings = getKeyBindings()
  expect(keyBindings).toBeDefined()
})

test('registers one explorer Escape keybinding', () => {
  const keyBindings = getKeyBindings()
  const escapeKeyBindings = keyBindings.filter(({ key, when }) => key === KeyCode.Escape && when === WhenExpression.FocusExplorer)

  expect(escapeKeyBindings).toStrictEqual([
    {
      command: 'Explorer.handleEscape',
      key: KeyCode.Escape,
      when: WhenExpression.FocusExplorer,
    },
  ])
})

test('registers Space to open the focused item without moving focus', () => {
  const keyBindings = getKeyBindings()
  const spaceKeyBindings = keyBindings.filter(({ key, when }) => key === KeyCode.Space && when === WhenExpression.FocusExplorer)

  expect(spaceKeyBindings).toStrictEqual([
    {
      command: 'Explorer.handleClickCurrentButKeepFocus',
      key: KeyCode.Space,
      when: WhenExpression.FocusExplorer,
    },
  ])
})

test('allows the browser to dispatch native paste events', () => {
  const keyBindings = getKeyBindings()
  const pasteKeyBindings = keyBindings.filter(
    ({ key, when }) => key === (KeyModifier.CtrlCmd | KeyCode.KeyV) && when === WhenExpression.FocusExplorer,
  )

  expect(pasteKeyBindings).toStrictEqual([])
})
