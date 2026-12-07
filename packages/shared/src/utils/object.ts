// Helpers for plain objects (openspec change 261207-1136, IV7).

const PROTOTYPE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

/**
 * Gives the path of the first own key `__proto__`, `constructor` or `prototype` at any depth,
 * for example `filter.__proto__` (prototype pollution). Gives `undefined` when there is none.
 */
export function findPrototypeKey(
  value: unknown,
  path = '',
): string | undefined {
  if (value === null || typeof value !== 'object') return undefined;
  for (const key of Object.keys(value)) {
    const keyPath = path ? `${path}.${key}` : key;
    if (PROTOTYPE_KEYS.has(key)) return keyPath;
    const found = findPrototypeKey(
      (value as Record<string, unknown>)[key],
      keyPath,
    );
    if (found) return found;
  }
  return undefined;
}
