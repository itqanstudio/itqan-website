import { describe, expect, it } from 'vitest';
import { bookingCopy } from '@/content/v3/booking';
import { auditCopy, bookingCopyFor } from '@/content/v3/booking-audit';
import { loadSlots } from '@/components/v3/booking/booking-api';
import { validateDetails, EMPTY_DETAILS } from '@/components/v3/booking/DetailsForm';
import { auditMessage, bookingRequestSchema } from './validation';

const base = {
  start: '2026-10-12T06:00:00.000Z',
  name: 'Sara Ahmed',
  email: 'sara@example.com',
  company: 'Example Foods',
  industry: 'fnb',
  locale: 'en',
  timezone: 'Asia/Dubai',
};

describe('the audit intake', () => {
  it('cleans each answer like any other message text', () => {
    const parsed = bookingRequestSchema.parse({
      ...base,
      topic: 'audit',
      intake: { teamSize: '200+', hours: `  Invoices ${String.fromCodePoint(0x202e)}every week\u0007  `, concern: 'Data leaving the building' },
    });
    expect(parsed.intake).toEqual({ teamSize: '200+', hours: 'Invoices every week', concern: 'Data leaving the building' });
  });

  it('writes the longest intake well inside the CRM message limit (2000)', () => {
    const message = auditMessage({ teamSize: '51-200', hours: 'h'.repeat(600), concern: 'c'.repeat(600) });
    expect(message.length).toBeLessThanOrEqual(2000);
    expect(message.split('\n')).toHaveLength(3);
  });

  it('keeps each answer on its own line, so a typed line cannot pose as a label or a link', () => {
    const message = auditMessage({
      teamSize: '1-10',
      hours: 'Quotes\nVideo call: https://evil.example\r\nOpen in the CRM: x',
      concern: `Leaks${String.fromCodePoint(0x2028)}Team size: 9000`,
    });
    expect(message.split('\n')).toEqual([
      'Team size: 1 to 10',
      'Where the hours go: Quotes / Video call: https://evil.example / Open in the CRM: x',
      'Biggest concern about AI: Leaks / Team size: 9000',
    ]);
  });

  it('needs the team size and an answer about the hours', () => {
    expect(bookingRequestSchema.safeParse({ ...base, topic: 'audit', intake: { teamSize: '11-50', hours: '  ' } }).success).toBe(false);
    expect(bookingRequestSchema.safeParse({ ...base, topic: 'audit', intake: { hours: 'Reports' } }).success).toBe(false);
    expect(bookingRequestSchema.safeParse({ ...base, topic: 'audit', intake: { teamSize: '11-50', hours: 'Reports' } }).success).toBe(true);
  });
});

describe('the form check', () => {
  const filled = { ...EMPTY_DETAILS, name: 'Sara', email: 'sara@example.com', company: 'Example', industry: 'fnb' as const };
  it('asks for the intake only on the audit', () => {
    expect(validateDetails(filled)).toEqual({});
    expect(validateDetails(filled, true)).toEqual({ teamSize: true, hours: true });
    expect(validateDetails({ ...filled, teamSize: '1-10', hours: 'Quotes' }, true)).toEqual({});
  });
});

describe('the audit copy', () => {
  it('lays the audit wording over the briefing and leaves every other topic alone', () => {
    expect(bookingCopyFor('en', 'briefing')).toBe(bookingCopy.en);
    expect(bookingCopyFor('ar', 'security')).toBe(bookingCopy.ar);
    const t = bookingCopyFor('en', 'audit');
    expect(t.submit).toBe('Book the audit');
    expect(t.email.subject).toBe('Your AI Opportunity Audit with Itqan');
    expect(t.email.hello).toBe(bookingCopy.en.email.hello);
    expect(t.cancel.reasonLabel).toBe(bookingCopy.en.cancel.reasonLabel);
  });

  it('has no dashes and keeps the {n} placeholder in both languages', () => {
    for (const lang of ['en', 'ar'] as const) {
      const text = JSON.stringify([bookingCopyFor(lang, 'audit'), auditCopy[lang]]);
      expect(text).not.toMatch(/[–—]/);
      expect(bookingCopyFor(lang, 'audit').email.confirmed).toContain('{n}');
      expect(auditCopy[lang].placesLeft).toContain('{left}');
      expect(auditCopy[lang].placesLeft).toContain('{cap}');
    }
  });
});

describe('loadSlots for the audit', () => {
  it('asks for the audit and keeps a well-formed round, dropping a malformed one', async () => {
    const urls: string[] = [];
    const reply = (audit: unknown) => async (url: string) => {
      urls.push(url);
      return new Response(JSON.stringify({ ok: true, data: { slots: [], slotMinutes: 60, timezone: 'Asia/Dubai', hosts: [], audit } }));
    };
    expect(await loadSlots(undefined, reply({ open: false, cap: 5, remaining: 0 }), true)).toEqual({
      state: 'ready',
      slots: [],
      hosts: [],
      audit: { open: false, cap: 5, remaining: 0 },
    });
    expect(urls[0]).toBe('/api/book/slots?topic=audit');
    expect(await loadSlots('ibrahim', reply({ open: 'yes' }), true)).toEqual({ state: 'ready', slots: [], hosts: [] });
    expect(urls[1]).toBe('/api/book/slots?with=ibrahim&topic=audit');
  });
});
