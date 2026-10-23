import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { GET as getSlots } from '@/app/api/book/slots/route';
import { POST as postBook } from '@/app/api/book/route';
import { clearFounderMemory } from '@/lib/scheduling/founders-mail';
import type { BookingForEmail } from './contract';
import { verifySignature } from './hmac';
import { clearReplayMemory } from './replay';
import { forgetSlots } from './slots-cache';

/*
 * The AI Opportunity Audit through the public booking routes, whole requests
 * inside the process: the CRM is a stubbed fetch, mail prints to the log
 * (development mode without SMTP). Same setup as routes.test.ts.
 */

const SECRET = 'test-secret-0123456789abcdef0123456789abcdef';
const ORIGIN = 'https://itqanstudio.com';
const TOKEN = 'tok_abcdefghijklmnopqrstuvwxyz';

const booking: BookingForEmail = {
  id: '4f9a2b1c-0000-4000-8000-000000000002',
  start: '2026-10-12T06:00:00.000Z',
  end: '2026-10-12T07:00:00.000Z',
  guestName: 'Sara Ahmed',
  guestEmail: 'sara@example.com',
  company: 'Example Foods',
  role: 'COO',
  industry: 'fnb',
  message: 'AI Opportunity Audit intake',
  topic: 'audit',
  locale: 'en',
  guestTimezone: 'Asia/Dubai',
  host: { slug: 'ibrahim', name: 'Ibrahim Shareef', email: 'ibrahim@itqanstudio.com', meetingUrl: null },
  team: [{ name: 'Ibrahim Shareef', email: 'ibrahim@itqanstudio.com', isHost: true }],
};

const form = {
  start: booking.start,
  name: 'Sara Ahmed',
  email: 'sara@example.com',
  company: 'Example Foods',
  role: 'COO',
  industry: 'fnb',
  message: '',
  locale: 'en',
  timezone: 'Asia/Dubai',
  topic: 'audit',
  intake: { teamSize: '11-50', hours: 'Supplier emails and the weekly sales report', concern: '' },
  leave_empty: '',
};

const auditSlots = {
  slotMinutes: 60,
  timezone: 'Asia/Dubai',
  hosts: [{ slug: 'ibrahim', name: 'Ibrahim Shareef' }],
  slots: [{ start: booking.start, hosts: ['ibrahim'] }],
  audit: { open: true, cap: 5, remaining: 2 },
};

let ipCounter = 0;
let printed: string[] = [];
let crmCalls: Array<{ url: string; init: RequestInit }> = [];

function nextIp(): string {
  ipCounter += 1;
  return `198.51.100.${ipCounter}`;
}

function crm(status: number, body: unknown): void {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init: RequestInit) => {
      crmCalls.push({ url, init });
      return new Response(JSON.stringify(body), { status });
    }),
  );
}

function request(url: string, init: { method?: string; headers?: Record<string, string>; body?: string } = {}): NextRequest {
  const options = { method: init.method ?? 'GET', headers: { 'x-forwarded-for': nextIp(), ...init.headers }, body: init.body, duplex: 'half' };
  return new NextRequest(url, options as ConstructorParameters<typeof NextRequest>[1]);
}

function bookRequest(body: unknown): NextRequest {
  return request('http://localhost/api/book', { method: 'POST', headers: { 'content-type': 'application/json', origin: ORIGIN }, body: JSON.stringify(body) });
}

const to = (address: string) => printed.filter((m) => m.includes(`to=${address} `));

beforeEach(() => {
  printed = [];
  crmCalls = [];
  clearReplayMemory();
  clearFounderMemory();
  forgetSlots();
  vi.stubEnv('ITQAN_BOOKING_SECRET', SECRET);
  vi.stubEnv('CRM_API_ORIGIN', 'http://localhost:3999');
  vi.stubEnv('NODE_ENV', 'development');
  ['SES_SMTP_HOST', 'SES_SMTP_PORT', 'SES_SMTP_USERNAME', 'SES_SMTP_PASSWORD', 'CONTACT_FROM_EMAIL'].forEach((k) => vi.stubEnv(k, ''));
  vi.spyOn(console, 'info').mockImplementation((msg: string) => {
    printed.push(msg);
  });
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('GET /api/book/slots?topic=audit', () => {
  it('asks the CRM for the audit, signs that path, and hands the widget the round', async () => {
    crm(200, { ok: true, data: auditSlots });
    const res = await getSlots(request('http://localhost/api/book/slots?topic=audit'));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      ok: true,
      data: { slots: [booking.start], slotMinutes: 60, timezone: 'Asia/Dubai', hosts: auditSlots.hosts, audit: { open: true, cap: 5, remaining: 2 } },
    });
    expect(crmCalls[0].url).toBe('http://localhost:3999/api/integrations/website/slots?topic=audit');
    const header = (crmCalls[0].init.headers as Record<string, string>)['x-itqan-signature'];
    expect(verifySignature({ secret: SECRET, header, method: 'GET', pathWithQuery: '/api/integrations/website/slots?topic=audit', body: '' }).ok).toBe(true);
  });

  it('keeps the audit and the briefing apart in the cache', async () => {
    crm(200, { ok: true, data: auditSlots });
    await getSlots(request('http://localhost/api/book/slots?topic=audit'));
    crm(200, { ok: true, data: { ...auditSlots, slotMinutes: 30, audit: undefined } });
    const briefing = await (await getSlots(request('http://localhost/api/book/slots'))).json();
    expect(briefing.data.slotMinutes).toBe(30);
    expect(briefing.data.audit).toBeUndefined();
    expect(crmCalls.map((c) => c.url)).toEqual([
      'http://localhost:3999/api/integrations/website/slots?topic=audit',
      'http://localhost:3999/api/integrations/website/slots',
    ]);
  });

  it('combines ?with= and ?topic=audit, and refuses any other topic without calling the CRM', async () => {
    crm(200, { ok: true, data: auditSlots });
    await getSlots(request('http://localhost/api/book/slots?with=ibrahim&topic=audit'));
    expect(crmCalls[0].url).toBe('http://localhost:3999/api/integrations/website/slots?with=ibrahim&topic=audit');
    const res = await getSlots(request('http://localhost/api/book/slots?topic=demo'));
    expect(res.status).toBe(400);
    expect(crmCalls).toHaveLength(1);
  });

  it('fails closed when the CRM answers the audit without its round (a CRM before the audit release)', async () => {
    const { audit: _audit, ...noRound } = auditSlots;
    crm(200, { ok: true, data: { ...noRound, slotMinutes: 30 } });
    const res = await getSlots(request('http://localhost/api/book/slots?topic=audit'));
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ ok: false, error: 'paused' });
  });

  it('drops a malformed round from the CRM instead of trusting it (503 paused)', async () => {
    crm(200, { ok: true, data: { ...auditSlots, audit: { open: true, cap: 5, remaining: -1 } } });
    const res = await getSlots(request('http://localhost/api/book/slots?topic=audit'));
    expect(res.status).toBe(503);
  });
});

describe('POST /api/book for an audit', () => {
  it('sends the CRM the audit topic with the intake written as the message', async () => {
    crm(201, { ok: true, data: { booking, cancelToken: TOKEN } });
    const res = await postBook(bookRequest({ ...form, message: 'typed by a script' }));
    expect(res.status).toBe(201);
    const sent = JSON.parse(String(crmCalls[0].init.body)) as Record<string, unknown>;
    expect(sent.topic).toBe('audit');
    expect(sent).not.toHaveProperty('intake');
    expect(sent.message).toBe(
      [
        'Team size: 11 to 50',
        'Where the hours go: Supplier emails and the weekly sales report',
        'Biggest concern about AI: -',
      ].join('\n'),
    );
  });

  it('emails the guest in audit words, with an audit cancel link', async () => {
    crm(201, { ok: true, data: { booking, cancelToken: TOKEN } });
    await postBook(bookRequest(form));
    const guest = to('sara@example.com')[0];
    expect(guest).toContain('Your AI Opportunity Audit with Itqan');
    expect(guest).toContain('Your 60-minute AI Opportunity Audit with Itqan is booked.');
    expect(guest).toContain(`https://itqanstudio.com/book/cancel/${TOKEN}?topic=audit`);
    expect(guest).not.toContain('briefing');
  });

  it('tells the founders it is an audit and shows the intake', async () => {
    crm(201, { ok: true, data: { booking: { ...booking, message: 'Team size: 11 to 50' }, cancelToken: TOKEN } });
    await postBook(bookRequest(form));
    const founder = to('ibrahim@itqanstudio.com')[0];
    expect(founder).toContain('[audit]');
    expect(founder).toContain('New audit, 60 minutes.');
    expect(founder).toContain('Audit intake:');
    expect(founder).toContain('Team size: 11 to 50');
  });

  it('refuses an audit without its intake, and an intake on a briefing, without calling the CRM', async () => {
    crm(201, { ok: true, data: { booking, cancelToken: TOKEN } });
    const { intake: _intake, ...noIntake } = form;
    expect((await postBook(bookRequest(noIntake))).status).toBe(400);
    expect((await postBook(bookRequest({ ...form, topic: 'briefing' }))).status).toBe(400);
    expect((await postBook(bookRequest({ ...form, intake: { ...form.intake, teamSize: '5000' } }))).status).toBe(400);
    expect((await postBook(bookRequest({ ...form, intake: { ...form.intake, hours: 'x'.repeat(601) } }))).status).toBe(400);
    expect(crmCalls).toHaveLength(0);
  });

  it('a full round answers like a taken time (409), so the widget reloads and shows the round closed', async () => {
    crm(409, { ok: false, error: 'unavailable' });
    expect((await postBook(bookRequest({ ...form, email: 'full-round@example.com' }))).status).toBe(409);
  });
});
