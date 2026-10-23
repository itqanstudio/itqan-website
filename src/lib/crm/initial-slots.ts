import { rateLimit } from '@/lib/rate-limit';
import { fetchSlots } from './client';
import { cachedSlots, forgetSlots, peekSlots } from './slots-cache';
import type { WidgetSlots } from './widget-slots';

/*
 * Free times for the first paint of /book, so the heading can say "30-minute"
 * and the widget opens without a loading state. Bounded three ways so page
 * views cannot turn into a stream of CRM calls: a short timeout, the shared 20
 * second cache per host filter (slots-cache.ts, also behind /api/book/slots),
 * and a per-connection cap on misses. Any miss returns null and the widget
 * loads the times itself through the rate-limited /api/book/slots.
 */

export const PAGE_TIMEOUT_MS = 3_000;
const PER_IP_PER_MINUTE = 20;

/** Test hook: forget the shared slot cache. */
export function clearInitialSlotsCache(): void {
  forgetSlots();
}

/** `audit`: the first paint of /audit, with the audit's own length and round. */
export async function initialSlots(withSlug: string | undefined, ip: string, now: number = Date.now(), audit = false): Promise<WidgetSlots | null> {
  const hit = peekSlots(withSlug, now, audit);
  if (hit) return usable(hit, audit);
  if (!rateLimit(`book-page:${ip}`, PER_IP_PER_MINUTE, 60_000).allowed) return null;

  const result = await cachedSlots(withSlug, () => fetchSlots(withSlug, { timeoutMs: PAGE_TIMEOUT_MS }, audit), now, 'page', audit);
  return result.ok ? usable(result.data, audit) : null;
}

/** Audit times without their round come from a CRM before the audit: none (the widget then shows "paused"). */
function usable(slots: WidgetSlots, audit: boolean): WidgetSlots | null {
  return audit && !slots.audit ? null : slots;
}
