/** Igualdade pelo conteúdo. O Postgres devolve as chaves em outra ordem, e o JSON some com `undefined`. */
export function igual(a: unknown, b: unknown): boolean {
  if (a === b) return true
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false
  const [x, y] = [a as Record<string, unknown>, b as Record<string, unknown>]
  return [...new Set([...Object.keys(x), ...Object.keys(y)])].every((k) => igual(x[k], y[k]))
}
