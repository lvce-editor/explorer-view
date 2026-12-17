import { test, expect } from '@jest/globals'
import * as ValidateFileName2 from '../src/parts/ValidateFileName2/ValidateFileName2.ts'

const nonBreakingSpace = '\u{A0}'

test('validateFileName2 - empty name', () => {
  const result = ValidateFileName2.validateFileName2('')
  expect(result).toBe('A file or folder name must be provided.')
})

test.each([' ', ' '.repeat(2), '\t', '\n', nonBreakingSpace])('validateFileName2 - whitespace-only name %j', (name) => {
  const result = ValidateFileName2.validateFileName2(name)
  expect(result).toBe('A file or folder name must be provided.')
})

test.each([
  { expected: '', name: 'validateFileName2 - name starting with dot (allowed)', value: '.hidden' },
  { expected: '', name: 'validateFileName2 - dotfile like .git (allowed)', value: '.git' },
  { expected: '', name: 'validateFileName2 - dotfile like .editorconfig (allowed)', value: '.editorconfig' },
  {
    expected: 'The name . is not valid as a file or folder name. Please choose a different name.',
    name: 'validateFileName2 - reserved name "." (not allowed)',
    value: '.',
  },
  {
    expected: 'The name .. is not valid as a file or folder name. Please choose a different name.',
    name: 'validateFileName2 - reserved name ".." (not allowed)',
    value: '..',
  },
] as const)('$name', ({ expected, value }) => {
  const result = ValidateFileName2.validateFileName2(value)
  expect(result).toBe(expected)
})

test('validateFileName2 - reserved name "..." (not allowed)', () => {
  const result = ValidateFileName2.validateFileName2('...')
  expect(result).toBe('The name ... is not valid as a file or folder name. Please choose a different name.')
})

test('validateFileName2 - reserved name "../" (not allowed)', () => {
  const result = ValidateFileName2.validateFileName2('../')
  expect(result).toBe('The name ../ is not valid as a file or folder name. Please choose a different name.')
})

test('validateFileName2 - name starting with "../" (not allowed)', () => {
  const result = ValidateFileName2.validateFileName2('../file.txt')
  expect(result).toBe('The name ../file.txt is not valid as a file or folder name. Please choose a different name.')
})

test('validateFileName2 - name starting with "../" folder (not allowed)', () => {
  const result = ValidateFileName2.validateFileName2('../folder')
  expect(result).toBe('The name ../folder is not valid as a file or folder name. Please choose a different name.')
})

test('validateFileName2 - name starting with slash', () => {
  const result = ValidateFileName2.validateFileName2('/file')
  expect(result).toBe('A file or folder name cannot start with a slash.')
})

test('validateFileName2 - name starting with backslash', () => {
  const result = ValidateFileName2.validateFileName2('\\file')
  expect(result).toBe('A file or folder name cannot start with a backslash.')
})

test('validateFileName2 - valid name', () => {
  const result = ValidateFileName2.validateFileName2('valid-file.txt')
  expect(result).toBe('')
})

test('validateFileName2 - preserves surrounding whitespace in a non-whitespace name', () => {
  const result = ValidateFileName2.validateFileName2(' valid-file.txt ')
  expect(result).toBe('')
})

test('validateFileName2 - file already exists', () => {
  const siblingFileNames = ['existing-file.txt', 'another-file.js']
  const result = ValidateFileName2.validateFileName2('existing-file.txt', siblingFileNames)
  expect(result).toBe('A file or folder **existing-file.txt** already exists at this location. Please choose a different name.')
})

test('validateFileName2 - file does not exist', () => {
  const siblingFileNames = ['existing-file.txt', 'another-file.js']
  const result = ValidateFileName2.validateFileName2('new-file.txt', siblingFileNames)
  expect(result).toBe('')
})
