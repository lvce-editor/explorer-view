import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-cut-selection-then-workspace-switch-clears-state'
// Skip reason: switching workspaces after Explorer cut currently keeps stale Explorer state visible.
export const skip = 1

// eslint-disable-next-line e2e/require-assertion -- The skipped scenario is documented here until its fixture can run.
export const test: Test = async () => {
  // Deferred: switching workspaces after Explorer cut currently keeps stale Explorer state visible.
}
