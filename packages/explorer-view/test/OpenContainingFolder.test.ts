import { expect, test } from '@jest/globals'
import { RendererWorker as RpcRendererWorker } from '@lvce-editor/rpc-registry'
import type { ExplorerState } from '../src/parts/ExplorerState/ExplorerState.ts'
import { createDefaultState } from '../src/parts/CreateDefaultState/CreateDefaultState.ts'
import { openContainingFolder } from '../src/parts/OpenContainingFolder/OpenContainingFolder.ts'

test('openContainingFolder', async () => {
  using mockRpc = RpcRendererWorker.registerMockRpc({
    'OpenNativeFolder.openNativeFolder'() {},
  })
  const mockState: ExplorerState = {
    ...createDefaultState(),
    focusedIndex: 0,
    items: [{ depth: 0, name: 'test.txt', selected: false, type: 1, uri: '/test.txt' }],
  }
  const result = await openContainingFolder(mockState)
  expect(mockRpc.invocations).toStrictEqual(expect.arrayContaining([['OpenNativeFolder.openNativeFolder', '']]))
  expect(result).toBe(mockState)
})
