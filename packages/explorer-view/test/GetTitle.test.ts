import { expect, test } from '@jest/globals'
import { createDefaultState } from '../src/parts/CreateDefaultState/CreateDefaultState.ts'
import * as GetTitle from '../src/parts/GetTitle/GetTitle.ts'

test.each([
  {
    expected: 'project',
    name: 'getTitle - returns workspace name',
    overrides: {
      root: '/home/test/project',
    },
  },
  {
    expected: 'project',
    name: 'getTitle - returns workspace name from uri',
    overrides: {
      pathSeparator: '\\',
      root: 'file:///home/test/project',
    },
  },
  {
    expected: 'project name',
    name: 'getTitle - decodes workspace name from uri',
    overrides: {
      root: 'file:///home/test/project%20name',
    },
  },
  {
    expected: 'Explorer',
    name: 'getTitle - returns explorer when no folder is open',
    overrides: {
      root: '',
    },
  },
  {
    expected: 'project',
    name: 'getTitle - ignores trailing separator',
    overrides: {
      root: '/home/test/project/',
    },
  },
  {
    expected: '/',
    name: 'getTitle - uses full root when path has no basename',
    overrides: {
      root: '/',
    },
  },
  {
    expected: 'project [SSH: example.com]',
    name: 'getTitle - adds remote ssh host',
    overrides: {
      root: 'remote-ssh://example.com/home/test/project',
    },
  },
  {
    expected: 'project [SSH: example.com]',
    name: 'getTitle - excludes remote ssh username and port',
    overrides: {
      root: 'remote-ssh://user@example.com:2222/home/test/project',
    },
  },
  {
    expected: 'project name [SSH: example.com]',
    name: 'getTitle - decodes remote ssh workspace name and ignores trailing slash',
    overrides: {
      root: 'remote-ssh://example.com/home/test/project%20name/',
    },
  },
  {
    expected: '/ [SSH: example.com]',
    name: 'getTitle - adds remote ssh host to remote root',
    overrides: {
      root: 'remote-ssh://example.com/',
    },
  },
  {
    expected: 'project',
    name: 'getTitle - does not add remote ssh suffix when host is missing',
    overrides: {
      root: 'remote-ssh:///home/test/project',
    },
  },
  {
    expected: 'about-view [devcontainer]',
    name: 'getTitle - adds devcontainer suffix and removes marker from workspace path',
    overrides: {
      root: '/workspaces/about-view!',
    },
  },
  {
    expected: 'about-view [devcontainer]',
    name: 'getTitle - adds devcontainer suffix to URI workspace',
    overrides: {
      root: 'devcontainers:///workspaces/about-view!',
    },
  },
  {
    expected: 'about view [devcontainer]',
    name: 'getTitle - decodes devcontainer folder name',
    overrides: {
      root: 'devcontainers:///workspaces/about%20view!',
    },
  },
  {
    expected: 'about-view! [devcontainer]',
    name: 'getTitle - keeps a literal encoded exclamation mark in devcontainer folder name',
    overrides: {
      root: 'devcontainers:///workspaces/about-view%21!',
    },
  },
] as const)('$name', ({ expected, overrides }) => {
  expect(GetTitle.getTitle({ ...createDefaultState(), ...overrides })).toBe(expected)
})
