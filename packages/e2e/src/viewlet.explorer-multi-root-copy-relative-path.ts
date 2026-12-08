import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-multi-root-copy-relative-path'
// Skip reason: Explorer and the e2e Workspace helper currently expose a single root via Workspace.setUri(path).
export const skip = 1

// eslint-disable-next-line e2e/require-assertion -- The skipped scenario is documented here until its fixture can run.
export const test: Test = async () => {
  // Deferred: Explorer and the e2e Workspace helper currently expose a single root via Workspace.setUri(path).
  // Implement this when product and harness support opening multiple workspace roots.
}
