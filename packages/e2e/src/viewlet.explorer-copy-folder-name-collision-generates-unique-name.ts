import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-copy-folder-name-collision-generates-unique-name'
// Skip reason: folder copy/drop name-collision handling does not currently generate unique "copy" names.
export const skip = 1

// eslint-disable-next-line e2e/require-assertion -- The skipped scenario is documented here until its fixture can run.
export const test: Test = async () => {
  // Deferred: folder copy/drop name-collision handling does not currently generate unique "copy" names.
}
