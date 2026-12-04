import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-refresh-after-permission-restored'
// Skip reason: the e2e runner does not register the FileSystemProvider.setError hook needed to simulate permission restoration.
export const skip = 1

// eslint-disable-next-line e2e/require-assertion -- The skipped scenario is documented here until its fixture can run.
export const test: Test = async () => {
  // Deferred: the e2e runner does not register the FileSystemProvider.setError hook needed to simulate permission restoration.
}
