import { test, expect } from '@jest/globals'
import { RendererWorker } from '@lvce-editor/rpc-registry'
import type { ExplorerState } from '../src/parts/ExplorerState/ExplorerState.ts'
import { createDefaultState } from '../src/parts/CreateDefaultState/CreateDefaultState.ts'
import * as DirentType from '../src/parts/DirentType/DirentType.ts'
import * as FocusId from '../src/parts/FocusId/FocusId.ts'
import * as InputSource from '../src/parts/InputSource/InputSource.ts'
import { revealItem } from '../src/parts/RevealItem/RevealItem.ts'

test('revealItem - excluded uri leaves state unchanged', async () => {
  const state: ExplorerState = {
    ...createDefaultState(),
    excluded: ['**/.git'],
    focused: true,
    focusedIndex: 0,
    items: [{ depth: 1, name: 'visible.txt', selected: false, type: DirentType.File, uri: '/root/visible.txt' }],
    pathSeparator: '/',
    root: '/root',
  }

  await expect(revealItem(state, '/root/.git/config')).resolves.toBe(state)
})

test('revealItem - item not found', async () => {
  using mockRpc = RendererWorker.registerMockRpc({
    'FileSystem.readDirWithFileTypes'() {
      return []
    },
  })

  const state = createDefaultState()
  const newState = await revealItem(state, 'test')
  expect(newState.items).toStrictEqual([])
  expect(mockRpc.invocations.filter(([method]) => method !== 'FileSystem.getDirectoryVersion')).toStrictEqual([])
})

test('revealItem - uri outside root', async () => {
  using mockRpc = RendererWorker.registerMockRpc({
    'FileSystem.readDirWithFileTypes'() {
      return []
    },
  })

  const state: ExplorerState = {
    ...createDefaultState(),
    root: '/root',
  }
  const newState = await revealItem(state, 'non-existent:///some-file.txt')
  expect(newState).toStrictEqual(state)
  expect(mockRpc.invocations.filter(([method]) => method !== 'FileSystem.getDirectoryVersion')).toStrictEqual([])
})

test('revealItem - item found', async () => {
  using mockRpc = RendererWorker.registerMockRpc({
    'FileSystem.readDirWithFileTypes'() {
      return []
    },
  })

  const state: ExplorerState = {
    ...createDefaultState(),
    items: [
      {
        depth: 0,
        name: 'test',
        selected: false,
        type: 1,
        uri: '/root/test',
      },
    ],
    pathSeparator: '/',
    root: '/root',
  }
  const newState = await revealItem(state, '/root/test')
  expect(newState.items[0].uri).toBe('/root/test')
  expect(newState.focus).toBe(FocusId.List)
  expect(newState.inputSource).toBe(InputSource.Script)
  expect(mockRpc.invocations.filter(([method]) => method !== 'FileSystem.getDirectoryVersion')).toStrictEqual([])
})

test('revealItem - reveals hidden item inside root', async () => {
  using mockRpc = RendererWorker.registerMockRpc({
    'FileSystem.readDirWithFileTypes'(path: string) {
      if (path === '/workspace') {
        return [{ name: 'src', type: DirentType.Directory }]
      }
      if (path === '/workspace/src') {
        return [{ name: 'index.ts', type: DirentType.File }]
      }
      throw new Error(`unexpected read ${path}`)
    },
  })

  const state: ExplorerState = {
    ...createDefaultState(),
    maxLineY: 5,
    root: '/workspace',
  }
  const newState = await revealItem(state, '/workspace/src/index.ts')
  expect(newState.focusedIndex).toBe(1)
  expect(newState.items).toStrictEqual([
    { depth: 1, name: 'src', posInSet: 1, selected: false, setSize: 1, type: DirentType.DirectoryExpanded, uri: '/workspace/src' },
    { depth: 2, name: 'index.ts', posInSet: 1, selected: false, setSize: 1, type: DirentType.File, uri: '/workspace/src/index.ts' },
  ])
  expect(mockRpc.invocations.filter(([method]) => method !== 'FileSystem.getDirectoryVersion')).toStrictEqual([
    ['FileSystem.readDirWithFileTypes', '/workspace'],
    ['FileSystem.readDirWithFileTypes', '/workspace/src'],
  ])
})

test('revealItem - reveals file inside collapsed scoped package folder', async () => {
  const root = 'file:///home/user/workspace'
  using mockRpc = RendererWorker.registerMockRpc({
    'FileSystem.readDirWithFileTypes'(path: string) {
      if (path === `${root}/node_modules`) {
        return [{ name: '@types', type: DirentType.Directory }]
      }
      if (path === `${root}/node_modules/@types`) {
        return [{ name: 'node', type: DirentType.Directory }]
      }
      if (path === `${root}/node_modules/@types/node`) {
        return [{ name: 'path.d.ts', type: DirentType.File }]
      }
      throw new Error(`unexpected read ${path}`)
    },
  })

  const state: ExplorerState = {
    ...createDefaultState(),
    items: [
      { depth: 1, name: 'node_modules', selected: false, type: DirentType.Directory, uri: `${root}/node_modules` },
      { depth: 1, name: 'src', selected: false, type: DirentType.Directory, uri: `${root}/src` },
    ],
    maxLineY: 10,
    pathSeparator: '/',
    root,
  }
  const newState = await revealItem(state, `${root}/node_modules/@types/node/path.d.ts`)
  expect(newState.items.map((item) => item.uri)).toStrictEqual([
    `${root}/node_modules`,
    `${root}/node_modules/@types`,
    `${root}/node_modules/@types/node`,
    `${root}/node_modules/@types/node/path.d.ts`,
    `${root}/src`,
  ])
  expect(newState.focusedIndex).toBe(3)
  expect(newState.items[newState.focusedIndex].uri).toBe(`${root}/node_modules/@types/node/path.d.ts`)
  expect(mockRpc.invocations.filter(([method]) => method !== 'FileSystem.getDirectoryVersion')).toStrictEqual([
    ['FileSystem.readDirWithFileTypes', `${root}/node_modules`],
    ['FileSystem.readDirWithFileTypes', `${root}/node_modules/@types`],
    ['FileSystem.readDirWithFileTypes', `${root}/node_modules/@types/node`],
  ])
})
