/**
 * Short unique suffix for test data, so parallel tests never collide.
 * Example: uniqueId('user') → "user-lq3k9x-4821"
 */
export function uniqueId(prefix = 'pw'): string {
  const time = Date.now().toString(36);
  const random = Math.floor(Math.random() * 10_000)
    .toString()
    .padStart(4, '0');
  return `${prefix}-${time}-${random}`;
}
