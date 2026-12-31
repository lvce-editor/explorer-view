import { expect, test } from '@jest/globals'
import * as ExplorerStates from '../src/parts/ExplorerStates/ExplorerStates.ts'
import * as FilterUnchangedCss from '../src/parts/FilterUnchangedCss/FilterUnchangedCss.ts'
import * as RendererProcess from '../src/parts/RendererProcess/RendererProcess.ts'

// This file never connects a renderer process, so every css command is kept.
test('filterUnchangedCss - keeps css and forgets the sent css when the renderer process is not connected', () => {
  expect(RendererProcess.isConnected()).toBe(false)
  ExplorerStates.setRenderedCss(1, 'a')

  const result = FilterUnchangedCss.filterUnchangedCss(1, [['Viewlet.setCss', 1, 'a']], false)

  expect(result).toStrictEqual([['Viewlet.setCss', 1, 'a']])
  expect(ExplorerStates.getRenderedCss(1)).toBeUndefined()
})
