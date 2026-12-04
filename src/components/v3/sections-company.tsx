import Image from 'next/image';
import Link from 'next/link';
import type { SiteDict, Stat } from '@/content/v3/types';
import { caseCardId, caseCarryName } from '@/lib/v3/carry';
import { parseCount } from '@/lib/v3/motion';
import { STUDIO_EMAIL } from '@/lib/v3/seo';
import { BookLink } from './BookLink';
import { Lockup, Parts, Rich, Symbol, splitParts } from './brand';
import { bookHref } from './sections';

interface Props {
  t: SiteDict;
}

export function Stats({ items, className }: { items: readonly Stat[]; className?: string }) {
  return (
    <dl className={`stats ${className ?? ''}`}>
      {items.map((s) => (
        <div key={s.label}>
          <dt>{s.label}</dt>
          {/* A plain figure may count up on the home page (ScrollMotion); the real value is always rendered. */}
          <dd className={s.gradient ? 'g' : undefined} data-count={parseCount(s.value) ? s.value : undefined}>
            {s.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** A quote shown in its original language, marked so screen readers switch voice. */
export function Quote({ text, by, lang }: { text: string; by: string; lang: SiteDict['lang'] }) {
  const original = /[a-z]/i.test(text.slice(0, 12)) ? 'en' : lang;
  return (
    <figure className="quote" lang={original} dir={original === 'en' ? 'ltr' : 'rtl'}>
      <blockquote>“{text}”</blockquote>
      <figcaption>{by}</figcaption>
    </figure>
  );
}

export function Work({ t }: Props) {
  const s = t.work;
  const prefix = t.lang === 'en' ? '' : '/ar';
  return (
    <section className="s" id="work" aria-labelledby="work-title">
      <div className="wrap">
        <div className="head">
          <h2 id="work-title" data-reveal>
            <Rich value={s.title} />
          </h2>
          <p className="lead">{s.lead}</p>
        </div>
        <div className="inhouse" data-reveal>
          <span className="lab">{s.inHouse.label}</span>
          <p>{s.inHouse.text}</p>
        </div>
        {/* The cards' own box: a stacked card (ScrollMotion, wide screens) sticks only inside it. */}
        <div className="cases" id="cases">
          {s.cases.map((c) => (
            // The whole card is the link (the title's anchor is stretched over it), and its picture
            // and title carry into the case page: each shares a name with its twin there.
            <article key={c.slug} id={caseCardId(c.slug)} className="case" data-reveal>
              <div className="im" style={{ viewTransitionName: caseCarryName(c.slug, 'image') }}>
                <Image
                  src={c.image}
                  alt={c.imageAlt}
                  fill
                  sizes="(max-width: 900px) 100vw, 56vw"
                  style={{ objectPosition: c.imagePosition }}
                  priority={false}
                  loading="lazy"
                />
              </div>
              <div className="bd">
                <h3 lang="en" dir="ltr" style={{ justifySelf: 'start' }}>
                  {/* A plain link, not next/link: a full page load is what the browser can carry. */}
                  <a className="case-link" href={`${prefix}/work/${c.slug}`}>
                    <span className="case-title" style={{ viewTransitionName: caseCarryName(c.slug, 'title') }}>
                      {c.title}
                    </span>
                    {/* The button's words are part of the link's name, in the page's language, so
                        "read the case" finds this link by voice and a screen reader says what it does. */}
                    <span className="sr-only" lang={t.lang} dir={t.dir}>
                      . {s.read}
                    </span>
                  </a>
                </h3>
                <Parts value={c.kicker} className="client" />
                <p>{c.body}</p>
                <Stats items={c.stats} />
                {c.quote && <Quote text={c.quote.text} by={c.quote.by} lang={t.lang} />}
                <div className="btns">
                  {/* Looks like the button it was; the card's one link sits over it. */}
                  <span className="btn pri" aria-hidden="true">
                    {s.read}
                  </span>
                  {c.external && (
                    <a className="btn" href={c.external.href} target="_blank" rel="noopener noreferrer" lang="en">
                      {c.external.label}
                    </a>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
        <ul className="also">
          <li className="lab">{s.alsoLabel}</li>
          {s.also.map((a) => (
            <li key={a.name} className="v">
              <span lang="en">{a.name}</span>
              {a.note && <small>{a.note}</small>}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function Company({ t }: Props) {
  const s = t.company;
  return (
    <section className="s" id="company" aria-labelledby="company-title">
      <div className="wrap">
        <div className="team">
          <div className="portrait" data-reveal>
            <Image src="/v3/img/ceo-0.jpg" alt={s.portraitAlt} fill sizes="(max-width: 900px) 100vw, 52vw" />
          </div>
          <div className="say">
            <h2 id="company-title">
              <Rich value={s.title} />
            </h2>
            <figure className="note">
              {/* One span per word, so ScrollMotion can light them in turn; the spaces stay plain text,
                  so the quote reads and copies as one sentence. */}
              <blockquote>
                {/* Split on plain spaces only: a no-break space in the copy keeps its two words together. */}
                {s.quote.trim().split(/[ \t\n]+/).map((w, i) => (
                  <span key={i}>
                    {i > 0 && ' '}
                    <span className="w">{w}</span>
                  </span>
                ))}
              </blockquote>
              <figcaption>{s.quoteBy}</figcaption>
            </figure>
            <div>
              {s.people.map((p) => (
                <div key={p.name} className="person">
                  <b>{p.name}</b>
                  <Parts value={p.role} as="span" />
                </div>
              ))}
            </div>
          </div>
        </div>
        <ul className="offices">
          {s.offices.map((o) => (
            <li key={o.city} data-reveal>
              <b>{o.city}</b>
              <span>{o.note}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function Cta({ t }: Props) {
  const s = t.cta;
  return (
    <section className="cta" id="contact" aria-labelledby="cta-title">
      <div className="wrap">
        <span className="sym">
          <Symbol gid={`cta-sym-${t.lang}`} />
        </span>
        <h2 id="cta-title">
          <Rich value={s.title} />
        </h2>
        <p className="lead">{s.lead}</p>
        <BookLink className="btn pri" href={bookHref(t)} data-umami-event="cta-briefing" data-umami-event-place="bottom">
          {s.button}
        </BookLink>
        <p className="mail">
          {s.or}{' '}
          <a href={`mailto:${STUDIO_EMAIL}`} lang="en" dir="ltr">
            {STUDIO_EMAIL}
          </a>
        </p>
      </div>
    </section>
  );
}

export function Footer({ t }: Props) {
  const s = t.footer;
  const home = t.lang === 'en' ? '/' : '/ar';
  const [terms, cookies] = splitParts(s.rights);
  return (
    <footer className="f">
      <div className="wrap fcols">
        <div>
          <Link className="home" href={home} aria-label={t.nav.home}>
            <Lockup gid={`foot-sym-${t.lang}`} lang={t.lang} />
          </Link>
          <p className="line">{s.line}</p>
        </div>
        {s.cols.map((col) => (
          <div key={col.title}>
            <h3>{col.title}</h3>
            <ul>
              {col.links.map((l) => (
                <li key={l.label}>
                  {l.external ? (
                    <a href={l.href} target="_blank" rel="noopener noreferrer" lang="en">
                      {l.label}
                    </a>
                  ) : (
                    <a
                      href={l.href}
                      {...(/^(\/ar)?\/book(\?|$)/.test(l.href) ? { 'data-umami-event': 'cta-briefing', 'data-umami-event-place': 'footer' } : {})}
                    >
                      {l.label}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="fbot">
        <div className="wrap">
          <span className="parts">
            <span>
              © {new Date().getFullYear()} {splitParts(s.legal)[0]}
            </span>
            {splitParts(s.legal)
              .slice(1)
              .map((p) => (
                <span key={p}>{p}</span>
              ))}
          </span>
          <nav aria-label={t.lang === 'en' ? 'Legal' : 'قانوني'}>
            <a href="/terms">{terms}</a>
            <a href="/cookies">{cookies}</a>
          </nav>
        </div>
      </div>
    </footer>
  );
}
