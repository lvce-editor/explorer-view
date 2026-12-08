import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-unicode-normalization-names'
// Skip reason: the current memfs-backed e2e filesystem normalizes NFC/NFD names to one entry, so distinct-name behavior cannot be asserted here.
export const skip = 1

// eslint-disable-next-line e2e/require-assertion -- The skipped scenario is documented here until its fixture can run.
export const test: Test = async () => {
  // Deferred: the current memfs-backed e2e filesystem normalizes NFC/NFD names to one entry, so distinct-name behavior cannot be asserted here.
}
