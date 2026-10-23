import type { AuditRound, SlotsData } from './contract';

/**
 * What the booking widget reads from GET /api/book/slots: the shape it had
 * before the CRM (`slots` as UTC ISO strings, `slotMinutes`, `timezone`) plus
 * the hosts. Which host is free at which time stays on the server; the CRM
 * picks the host when the booking is made. `audit` comes only with the audit's
 * times (?topic=audit): whether its round is open and how many places are left.
 */
export interface WidgetSlots {
  slots: string[];
  slotMinutes: number;
  timezone: string;
  hosts: Array<{ slug: string; name: string }>;
  audit?: AuditRound;
}

export function toWidgetSlots(data: SlotsData): WidgetSlots {
  const starts = Array.from(new Set(data.slots.map((s) => s.start))).sort();
  return {
    slots: starts,
    slotMinutes: data.slotMinutes,
    timezone: data.timezone,
    hosts: data.hosts.map((h) => ({ slug: h.slug, name: h.name })),
    ...(data.audit ? { audit: { open: data.audit.open, cap: data.audit.cap, remaining: data.audit.remaining } } : {}),
  };
}
