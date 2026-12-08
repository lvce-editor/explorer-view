import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-drop-onto-symlink-folder'
// Skip reason: this e2e environment does not expose FileSystem.symlink, and Explorer drop handling does not resolve symlink targets yet.
export const skip = 1

// eslint-disable-next-line e2e/require-assertion -- The skipped scenario is documented here until its fixture can run.
export const test: Test = async () => {
  // Deferred: this e2e environment does not expose FileSystem.symlink, and Explorer drop handling does not resolve symlink targets yet.
}
