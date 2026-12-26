/** Returns a same-site path, or null. Rejects "//host" and "/\host", which browsers treat as another site. */
export function safeRedirectPath(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const path = value.trim();
  if (!/^\/(?![/\\])/.test(path) || /[\\\u0000-\u001f]/.test(path)) return null;
  return path;
}
