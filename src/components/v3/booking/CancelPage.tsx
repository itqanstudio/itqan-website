import { bookingCopyFor } from '@/content/v3/booking-audit';
import type { Lang } from '@/content/v3/types';
import { cancelRequestSchema } from '@/lib/scheduling/validation';
import { CancelButton } from './CancelButton';
import '@/styles/v3/book.css';

/**
 * The page behind the cancel link in the confirmation email. The booking lives
 * in the CRM, which has no "look up by token" call, so the page asks first (with
 * an optional reason) and shows the booked time once the cancel went through.
 * `audit`: the link came from an audit's confirmation (`?topic=audit`), so the
 * page says audit and rebooks on /audit; the token alone decides what is cancelled.
 */
export function CancelPage({ lang, token, audit = false }: { lang: Lang; token: string; audit?: boolean }) {
  const copy = bookingCopyFor(lang, audit ? 'audit' : 'briefing');
  const t = copy.cancel;
  const valid = cancelRequestSchema.safeParse({ token }).success;
  const page = audit ? '/audit' : '/book';
  const rebook = lang === 'en' ? page : `/ar${page}`;

  return (
    <section className="bk bk-cancel" aria-labelledby="cancel-title">
      <div className="wrap">
        <h1 id="cancel-title">{t.title}</h1>
        {valid ? (
          <CancelButton token={token} lang={lang} t={t} rebook={rebook} errors={{ server: copy.errors.server, paused: copy.errors.paused, rate: copy.errors.rate, network: copy.errors.network }} />
        ) : (
          <>
            <p className="lead">{t.notFound}</p>
            <a className="btn" href={rebook}>
              {t.rebook}
            </a>
          </>
        )}
      </div>
    </section>
  );
}
