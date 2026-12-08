// The public entry of the front error code (openspec changes 261203-1041, ER1, and 261203-1043, EM1). Import from '@/lib/errors'.
export {
  markErrorReported,
  reportClientError,
  toClientErrorReport,
  type ClientErrorReport,
  type ClientErrorSource,
} from "./report-error";
export { installGlobalErrorListeners } from "./global-listeners";
export { getErrorMessage } from "./error-message";
