/**
 * Which "test id" attribute does a site use? Developers add one of these to elements so tests
 * can find them reliably, and getByTestId() needs to know which one (TEST_ID_ATTRIBUTE).
 *
 * Reads the page's HTML and counts each common attribute. Pages that are drawn by JavaScript
 * after loading may show none here even though the browser sees them; then we say so.
 */
export const TEST_ID_CANDIDATES = [
  'data-testid',
  'data-test',
  'data-test-id',
  'data-qa',
  'data-cy',
  'data-automation-id',
] as const;

export async function countTestIds(url: string): Promise<Record<string, number> | undefined> {
  try {
    const response = await fetch(url, {
      headers: { 'user-agent': 'Mozilla/5.0 (playwright-ai-starter setup check)' },
      signal: AbortSignal.timeout(15_000),
    });
    const html = await response.text();
    const counts: Record<string, number> = {};
    for (const attribute of TEST_ID_CANDIDATES) {
      counts[attribute] = html.match(new RegExp(`\\s${attribute}=`, 'g'))?.length ?? 0;
    }
    return counts;
  } catch {
    return undefined;
  }
}

/** The most used attribute, if any is used at all. */
export function mostUsed(counts: Record<string, number> | undefined): { attribute: string; count: number } | undefined {
  if (!counts) return undefined;
  const [attribute, count] = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  return count > 0 ? { attribute, count } : undefined;
}
