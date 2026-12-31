import { beforeEach, expect, test } from '@jest/globals'
import { createMockRpc } from '@lvce-editor/rpc'
import * as ExplorerStates from '../src/parts/ExplorerStates/ExplorerStates.ts'
import * as FilterUnchangedCss from '../src/parts/FilterUnchangedCss/FilterUnchangedCss.ts'
import * as RendererProcess from '../src/parts/RendererProcess/RendererProcess.ts'

// Every css command in this file is for explorer 1, except where another uid is written out.
const css = (value: string): readonly any[] => ['Viewlet.setCss', 1, value]
const focus = (): readonly any[] => ['Viewlet.focusSelector', 1, '.ListItems']

beforeEach(() => {
  ExplorerStates.clear()
  RendererProcess.set(createMockRpc({ commandMap: {} }))
})

test('filterUnchangedCss - keeps css the first time it is seen', () => {
  const result = FilterUnchangedCss.filterUnchangedCss(1, [css('a')], false)

  expect(result).toStrictEqual([css('a')])
})

test('filterUnchangedCss - drops css equal to the css last sent for the explorer', () => {
  FilterUnchangedCss.filterUnchangedCss(1, [css('a')], false)

  const result = FilterUnchangedCss.filterUnchangedCss(1, [css('a')], false)

  expect(result).toStrictEqual([])
})

test('filterUnchangedCss - sends changed css, including A to B to A', () => {
  FilterUnchangedCss.filterUnchangedCss(1, [css('a')], false)

  expect(FilterUnchangedCss.filterUnchangedCss(1, [css('b')], false)).toStrictEqual([css('b')])
  expect(FilterUnchangedCss.filterUnchangedCss(1, [css('a')], false)).toStrictEqual([css('a')])
})

test('filterUnchangedCss - always keeps css on the first render, even when equal to the last sent css', () => {
  FilterUnchangedCss.filterUnchangedCss(1, [css('a')], false)

  const result = FilterUnchangedCss.filterUnchangedCss(1, [css('a')], true)

  expect(result).toStrictEqual([css('a')])
})

test('filterUnchangedCss - keeps css after a view is disposed and created again with the same uid', () => {
  FilterUnchangedCss.filterUnchangedCss(1, [css('a')], false)
  ExplorerStates.clear()

  const result = FilterUnchangedCss.filterUnchangedCss(1, [css('a')], true)

  expect(result).toStrictEqual([css('a')])
})

test('filterUnchangedCss - keeps the css of other explorers separate', () => {
  FilterUnchangedCss.filterUnchangedCss(1, [css('a')], false)

  expect(FilterUnchangedCss.filterUnchangedCss(2, [['Viewlet.setCss', 2, 'a']], false)).toStrictEqual([['Viewlet.setCss', 2, 'a']])
})

test('filterUnchangedCss - keeps non css commands in their original order', () => {
  FilterUnchangedCss.filterUnchangedCss(1, [css('a')], false)

  const result = FilterUnchangedCss.filterUnchangedCss(1, [focus(), css('a'), ['Viewlet.setFocusContext', 1, 'x']], false)

  expect(result).toStrictEqual([focus(), ['Viewlet.setFocusContext', 1, 'x']])
})
