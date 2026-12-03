// The public entry of the front error code (openspec change 261203-1041, ER1). Import from '@/lib/errors'.
export {
  markErrorReported,
  reportClientError,
  toClientErrorReport,
  type ClientErrorReport,
  type ClientErrorSource,
} from "./report-error";
export { installGlobalErrorListeners } from "./global-listeners";
