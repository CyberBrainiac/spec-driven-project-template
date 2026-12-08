// Helpers for thrown errors (openspec change 261207-1437).

/** The class name of an error. A DOMException uses its name, for example 'TimeoutError'. */
export function errorType(error: Error): string {
  if (error instanceof DOMException) return error.name;
  return error.constructor?.name || error.name;
}
