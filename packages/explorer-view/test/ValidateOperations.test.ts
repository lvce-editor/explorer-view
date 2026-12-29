import { test, expect } from '@jest/globals'
import type { FileOperation } from '../src/parts/FileOperation/FileOperation.ts'
import * as FileOperationType from '../src/parts/FileOperationType/FileOperationType.ts'
import * as ValidateOperations from '../src/parts/ValidateOperations/ValidateOperations.ts'

test('should return empty array when no operations provided', () => {
  const result = ValidateOperations.validateOperations([])
  expect(result).toStrictEqual([])
})

test('should return empty array when operations contain only non-copy operations', () => {
  const operations: FileOperation[] = [
    {
      path: '/home/user/file.txt',
      text: 'content',
      type: FileOperationType.CreateFile,
    },
    {
      path: '/home/user/folder',
      type: FileOperationType.CreateFolder,
    },
    {
      from: '/home/user/old.txt',
      isFolder: false,
      path: '/home/user/new.txt',
      type: FileOperationType.Rename,
    },
    {
      path: '/home/user/delete.txt',
      type: FileOperationType.Remove,
    },
  ]
  const result = ValidateOperations.validateOperations(operations)
  expect(result).toStrictEqual([])
})

test('should return empty array when copy operations are valid', () => {
  const operations: FileOperation[] = [
    {
      from: 'test:///folder1',
      path: 'test:///folder2',
      type: FileOperationType.Copy,
    },
    {
      from: 'test:///file.txt',
      path: 'test:///copied.txt',
      type: FileOperationType.Copy,
    },
  ]
  const result = ValidateOperations.validateOperations(operations)
  expect(result).toStrictEqual([])
})

test.each([
  { name: 'should return error when copying folder into its own subfolder', path: 'test:///folder1/subfolder' },
  { name: 'should return error when copying folder into nested subfolder', path: 'test:///folder1/subfolder/nested' },
  { name: 'should return error with Windows path separators', path: 'test:///folder1\\subfolder' },
] as const)('$name', ({ path }) => {
  const operations: FileOperation[] = [
    {
      from: 'test:///folder1',
      path,
      type: FileOperationType.Copy,
    },
  ]
  const result = ValidateOperations.validateOperations(operations)
  expect(result).toStrictEqual(['Cannot copy folder folder1 into a subfolder of itself'])
})

test.each([
  { name: 'should return empty array when copying file into folder', value: 'test:///file.txt', value2: 'test:///folder/file.txt' },
  { name: 'should return empty array when copying folder to different location', value: 'test:///folder1', value2: 'test:///folder2' },
  { name: 'should return empty array when copying folder to parent directory', value: 'test:///folder1/subfolder', value2: 'test:///folder1' },
  { name: 'should return empty array when paths are exactly the same', value: 'test:///folder1', value2: 'test:///folder1' },
] as const)('$name', ({ value, value2 }) => {
  const operations: FileOperation[] = [
    {
      from: value,
      path: value2,
      type: FileOperationType.Copy,
    },
  ]
  const result = ValidateOperations.validateOperations(operations)
  expect(result).toStrictEqual([])
})

test('should return errors for all invalid operations when multiple operations', () => {
  const operations: FileOperation[] = [
    {
      from: 'test:///folder1',
      path: 'test:///folder2', // valid
      type: FileOperationType.Copy,
    },
    {
      from: 'test:///folder3',
      path: 'test:///folder3/subfolder', // invalid
      type: FileOperationType.Copy,
    },
    {
      from: 'test:///folder4',
      path: 'test:///folder4/nested', // also invalid
      type: FileOperationType.Copy,
    },
  ]
  const result = ValidateOperations.validateOperations(operations)
  expect(result).toStrictEqual(['Cannot copy folder folder3 into a subfolder of itself', 'Cannot copy folder folder4 into a subfolder of itself'])
})

test('should handle mixed operation types with invalid copy', () => {
  const operations: FileOperation[] = [
    {
      path: 'test:///file.txt',
      text: 'content',
      type: FileOperationType.CreateFile,
    },
    {
      from: 'test:///folder1',
      path: 'test:///folder1/subfolder', // invalid
      type: FileOperationType.Copy,
    },
    {
      from: 'test:///old.txt',
      isFolder: false,
      path: 'test:///new.txt',
      type: FileOperationType.Rename,
    },
  ]
  const result = ValidateOperations.validateOperations(operations)
  expect(result).toStrictEqual(['Cannot copy folder folder1 into a subfolder of itself'])
})

test.each([
  { from: 'test:///folder1/', name: 'trailing separators', path: 'test:///folder1/subfolder/' },
  { from: 'test:///folder1', name: 'mixed path separators', path: 'test:///folder1\\subfolder' },
  { from: 'test:///folder1', name: 'relative paths', path: 'test:///folder1/subfolder' },
  { from: 'test:///a/b/c/d/e/folder1', name: 'deep nested paths', path: 'test:///a/b/c/d/e/folder1/subfolder' },
] as const)('should handle $name', ({ from, path }) => {
  const operations: FileOperation[] = [
    {
      from,
      path,
      type: FileOperationType.Copy,
    },
  ]
  const result = ValidateOperations.validateOperations(operations)
  expect(result).toStrictEqual(['Cannot copy folder folder1 into a subfolder of itself'])
})

test('should handle single character folder names', () => {
  const operations: FileOperation[] = [
    {
      from: 'test:///a',
      path: 'test:///a/b',
      type: FileOperationType.Copy,
    },
  ]
  const result = ValidateOperations.validateOperations(operations)
  expect(result).toStrictEqual(['Cannot copy folder a into a subfolder of itself'])
})

test('should handle folder names with special characters', () => {
  const operations: FileOperation[] = [
    {
      from: 'test:///folder-name_123',
      path: 'test:///folder-name_123/subfolder',
      type: FileOperationType.Copy,
    },
  ]
  const result = ValidateOperations.validateOperations(operations)
  expect(result).toStrictEqual(['Cannot copy folder folder-name_123 into a subfolder of itself'])
})

test('should handle empty folder names', () => {
  const operations: FileOperation[] = [
    {
      from: 'test:///',
      path: 'test:///subfolder',
      type: FileOperationType.Copy,
    },
  ]
  const result = ValidateOperations.validateOperations(operations)
  expect(result).toStrictEqual(['Cannot copy folder test: into a subfolder of itself'])
})
