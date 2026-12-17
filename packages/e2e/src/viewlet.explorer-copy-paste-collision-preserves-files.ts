import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'viewlet.explorer-copy-paste-collision-preserves-files'

export const test: Test = async ({ ClipBoard, Explorer, FileSystem, Workspace }) => {
  await ClipBoard.enableMemoryClipBoard()
  const tmpDir = await FileSystem.getTmpDir({ scheme: 'file' })
  const sourcePath = `${tmpDir}/source2.txt`
  const existingTargetPath = `${tmpDir}/target/source2.txt`
  const copiedPath = `${tmpDir}/target/source2 copy.txt`
  await FileSystem.writeFile(sourcePath, 'source two')
  await FileSystem.mkdir(`${tmpDir}/target`)
  await FileSystem.writeFile(existingTargetPath, 'destination two')
  await Workspace.setUri(tmpDir)

  await Explorer.focusIndex(1)
  await Explorer.handleCopy()
  await Explorer.focusIndex(0)
  await Explorer.handlePaste()

  await FileSystem.shouldHaveFile(sourcePath, 'source two')
  await FileSystem.shouldHaveFile(existingTargetPath, 'destination two')
  // eslint-disable-next-line e2e/prefer-should-have-helper -- the runtime FileSystem.shouldHaveFile compares the percent-encoded URL basename, so it cannot find "source2 copy.txt"
  const copiedContent = await FileSystem.readFile(copiedPath)
  if (copiedContent !== 'source two') {
    throw new Error(`Expected renamed copy to contain source content, got ${JSON.stringify(copiedContent)}`)
  }
}
