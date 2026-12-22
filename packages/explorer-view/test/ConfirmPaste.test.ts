import { expect, test } from '@jest/globals'
import { DialogWorker } from '@lvce-editor/rpc-registry'
import { confirmPaste } from '../src/parts/ConfirmPaste/ConfirmPaste.ts'

test('confirmPaste returns true when user confirms', async () => {
  using mockRpc = DialogWorker.registerMockRpc({
    'ConfirmPrompt.prompt'() {
      return true
    },
  })
  const result = await confirmPaste()
  expect(result).toBe(true)
  expect(mockRpc.invocations).toStrictEqual([['ConfirmPrompt.prompt', 'Are you sure you want to paste these files?', undefined]])
})

test('confirmPaste returns false when user cancels', async () => {
  using mockRpc = DialogWorker.registerMockRpc({
    'ConfirmPrompt.prompt'() {
      return false
    },
  })
  const result = await confirmPaste()
  expect(result).toBe(false)
  expect(mockRpc.invocations).toStrictEqual([['ConfirmPrompt.prompt', 'Are you sure you want to paste these files?', undefined]])
})
