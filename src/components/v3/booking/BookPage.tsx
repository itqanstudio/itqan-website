import { headers } from 'next/headers';
import { fill, type BookingCopy } from '@/content/v3/booking';
import { auditCopy, bookingCopyFor } from '@/content/v3/booking-audit';
import type { Lang } from '@/content/v3/types';
import { initialSlots } from '@/lib/crm/initial-slots';
import { ipFromHeaders } from '@/lib/scheduling/http';
import { Rich } from '../brand';
import { BookingWidget } from './BookingWidget';
import '@/styles/v3/book.css';
// A pressed "Book a briefing" button grows into this page's panel: the opt-in must be in the <head>.
import '@/styles/v3/carry-opt-in.css';

interface BookPageProps {
  lang: Lang;
  /** 'audit' is the AI Opportunity Audit page (/audit): its own copy, length, round and intake. */
  topic: 'briefing' | 'security' | 'audit';
  /** From `?with=<slug>`, already checked against the slug pattern. */
  withSlug?: string;
}

type Heading = BookingCopy['title'];

function heading(t: BookingCopy, minutes: number | undefined): Heading {
  if (!minutes) return t.titleNoLength;
  const [before, highlight, after] = t.title;
  return [fill(before, { n: minutes }), fill(highlight, { n: minutes }), after === undefined ? undefined : fill(after, { n: minutes })];
}

export async function BookPage({ lang, topic, withSlug }: BookPageProps) {
  const t = bookingCopyFor(lang, topic);
  const audit = topic === 'audit' ? auditCopy[lang] : undefined;
  // The CRM sets the call length; a slow or missing answer leaves the number out and the widget loads the times itself.
  const initial = await initialSlots(withSlug, ipFromHeaders(headers()), Date.now(), topic === 'audit');
  const minutes = initial?.slotMinutes;
  const points = [minutes ? fill(t.pointLength, { n: minutes }) : t.pointNoLength, ...t.points];
  return (
    <section className="bk" aria-labelledby="bk-title">
      <div className="wrap bk-grid">
        <div className="bk-intro">
          <h1 id="bk-title">
            <Rich value={heading(t, minutes)} />
          </h1>
          <p className="lead">{t.lead}</p>
          {audit && (
            <div className="bk-what">
              <h2>{audit.whatHappens.heading}</h2>
              <ol>
                {audit.whatHappens.steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </div>
          )}
          {topic === 'security' && <p className="bk-sec">{t.securityLead}</p>}
          <ul className="rule-list bk-points">
            <li className="bk-kind">{t.kicker}</li>
            {points.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </div>
        <BookingWidget t={t} lang={lang} topic={topic} audit={audit} withSlug={withSlug} initial={initial} />
      </div>
    </section>
  );
}

export function parseTopic(value: string | string[] | undefined): 'briefing' | 'security' {
  return value === 'security' ? 'security' : 'briefing';
}
