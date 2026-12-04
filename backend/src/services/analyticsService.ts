import { getRepository } from '../repositories/index.js';

/**
 * Records de-identified Section 17 analytics events without message text,
 * direct identifiers, detailed mood notes, or report narratives.
 */
export async function trackEvent(
  name: string,
  properties: Record<string, string | number | boolean> = {}
): Promise<void> {
  await getRepository().recordAnalyticsEvent({
    name,
    timestamp: new Date().toISOString(),
    properties,
  });
}
