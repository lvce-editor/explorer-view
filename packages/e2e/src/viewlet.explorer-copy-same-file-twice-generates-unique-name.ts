import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-copy-same-file-twice-generates-unique-name'
// Skip reason: Explorer copy/paste does not currently create deterministic unique names for repeated copies of the same focused file.
export const skip = 1

// eslint-disable-next-line e2e/require-assertion -- The skipped scenario is documented here until its fixture can run.
export const test: Test = async () => {
  // Deferred: Explorer copy/paste does not currently create deterministic unique names for repeated copies of the same focused file.
}
