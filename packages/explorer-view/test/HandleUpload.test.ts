import { expect, jest, test } from '@jest/globals'
import { RendererWorker as RpcRendererWorker } from '@lvce-editor/rpc-registry'
import { createDefaultState } from '../src/parts/CreateDefaultState/CreateDefaultState.ts'
import * as DirentType from '../src/parts/DirentType/DirentType.ts'
import { handleUpload } from '../src/parts/HandleUpload/HandleUpload.ts'

test('should upload a file', async () => {
  using mockRpc = RpcRendererWorker.registerMockRpc({
    'FileSystem.readDirWithFileTypes'() {
      return [{ name: 'test.txt', type: DirentType.File }]
    },
    'FileSystem.writeFile'(..._args: any[]) {
      // Mock implementation
    },
  })
  const state = createDefaultState()
  const file = { name: 'test.txt', text: jest.fn<File['text']>().mockResolvedValue('hello') }
  const dirents = [{ file, type: 1 }]
  const result = await handleUpload(state, dirents)
  expect(mockRpc.invocations).toContainEqual(['FileSystem.writeFile', expect.stringContaining('test.txt'), 'hello'])
  expect(result.items).toStrictEqual([expect.objectContaining({ name: 'test.txt', type: DirentType.File })])
})

test('should do nothing for empty dirents', async () => {
  using mockRpc = RpcRendererWorker.registerMockRpc({})
  const state = createDefaultState()
  await expect(handleUpload(state, [])).resolves.toBe(state)
  expect(mockRpc.invocations).toStrictEqual([])
})
