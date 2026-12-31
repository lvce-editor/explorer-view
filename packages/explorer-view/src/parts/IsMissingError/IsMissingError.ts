import { getErrorCode } from '../GetErrorCode/GetErrorCode.ts'

const missingCodes = ['ENOENT', 'ENOTDIR']

/**
Whether reading a folder failed because there is no such folder, as opposed to a folder that cannot be read right now.
*/
export const isMissingError = (error: unknown): boolean => {
  const message = String(error)
  return missingCodes.includes(getErrorCode(error)) || missingCodes.some((code) => message.includes(code))
}
