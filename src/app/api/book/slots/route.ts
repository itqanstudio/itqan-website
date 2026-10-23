import type { NextRequest } from 'next/server';
import { rateLimit } from '@/lib/rate-limit';
import { fetchSlots, isCrmDown } from '@/lib/crm/client';
import { cachedSlots } from '@/lib/crm/slots-cache';
import { parseHostSlug } from '@/lib/crm/slug';
import type { WidgetSlots } from '@/lib/crm/widget-slots';
import { clientIp, json } from '@/lib/scheduling/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/book/slots[?with=<slug>][&topic=audit]: every free start time from
 * the CRM, as UTC ISO strings, plus the call length, the studio time zone and
 * the hosts. `topic=audit` asks for the AI Opportunity Audit: its own length
 * and its round (`audit`: open, cap, places left); no other topic changes the
 * times. Served from the shared 20 second cache (slots-cache.ts), so many
 * visitors cost one CRM call per filter. CRM down or misconfigured: 503
 * "paused", which the widget turns into the "Booking is paused" message.
 */
export async function GET(req: NextRequest) {
  const limit = rateLimit(`slots:${clientIp(req)}`, 60, 60_000);
  if (!limit.allowed) {
    return json(429, { ok: false, error: 'Too many requests' }, { 'Retry-After': String(limit.retryAfterSeconds) });
  }

  const raw = req.nextUrl.searchParams.get('with');
  const withSlug = parseHostSlug(raw);
  if (raw && !withSlug) return json(400, { ok: false, error: 'invalid' });
  const topic = req.nextUrl.searchParams.get('topic');
  if (topic !== null && topic !== 'audit') return json(400, { ok: false, error: 'invalid' });
  const audit = topic === 'audit';

  const result = await cachedSlots(withSlug, () => fetchSlots(withSlug, undefined, audit), Date.now(), 'widget', audit);
  // A CRM from before the audit ignores ?topic=audit and answers briefing times with no round:
  // never offer those as an audit (fail closed, "paused").
  if (result.ok && audit && !result.data.audit) {
    console.error('[book/slots] the CRM answered the audit without its round; is the audit release deployed?');
    return json(503, { ok: false, error: 'paused' });
  }
  if (result.ok) return json<WidgetSlots>(200, { ok: true, data: result.data });
  if (!isCrmDown(result) && (result.error === 'invalid' || result.error === 'not_found')) {
    return json(400, { ok: false, error: 'invalid' });
  }
  return json(503, { ok: false, error: 'paused' });
}
