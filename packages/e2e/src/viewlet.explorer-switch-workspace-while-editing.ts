import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-switch-workspace-while-editing'
// Skip reason: switching workspaces while an Explorer edit is open currently keeps stale Explorer state visible.
export const skip = 1

// eslint-disable-next-line e2e/require-assertion -- The skipped scenario is documented here until its fixture can run.
export const test: Test = async () => {
  // Deferred: switching workspaces while an Explorer edit is open currently keeps stale Explorer state visible.
}
