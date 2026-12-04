import type { SiteDict } from '@/content/v3/types';
import { isIconName } from '@/lib/v3/brand';
import { FIELD_KINDS } from '@/lib/v3/motion';
import { Parts, PixelIcon, Rich, splitParts } from './brand';
import { PixelField } from './PixelField';
import { StepFields } from './StepFields';
import { AgentRun } from './AgentRun';
import { BookLink } from './BookLink';
import { VaultFigure } from './VaultFigure';

interface Props {
  t: SiteDict;
}

function bookHref(t: SiteDict, topic?: string): string {
  const base = t.lang === 'en' ? '/book' : '/ar/book';
  return topic ? `${base}?topic=${topic}` : base;
}

/**
 * The opening view: the headline, one paragraph and the two actions beside the pixel symbol.
 * Who it is for, the three promises and the platforms sit under them as the hero's last rows,
 * so nothing stands above the headline.
 */
export function Hero({ t }: Props) {
  const h = t.hero;
  return (
    <section className="hero" aria-labelledby="hero-title">
      {/* Decoration: the module grid and its passing band of light, under the content. */}
      <div className="hero-grid" aria-hidden="true">
        <i />
      </div>
      <div className="wrap hero-main">
        <div className="txt">
          <h1 id="hero-title">
            <Rich value={h.title} />
          </h1>
          <p className="lead">{h.lead}</p>
          <div className="btns">
            <BookLink className="btn pri" href={bookHref(t)} data-umami-event="cta-briefing" data-umami-event-place="hero">
              {h.primary}
            </BookLink>
            <a className="btn" href="#security">
              {h.secondary}
            </a>
          </div>
        </div>
        <PixelField label={h.canvasLabel} hint={h.hint} />
      </div>
      <div className="wrap">
        <div className="foot">
          <Parts value={h.kicker} className="for" />
          <ul className="parts keys">
            {h.meta.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        </div>
        <StripList t={t} />
      </div>
    </section>
  );
}

/** The platforms we work with: the hero's last row. */
function StripList({ t }: Props) {
  return (
    <ul className="strip" aria-label={t.strip.label}>
      <li className="lab" aria-hidden="true">
        {t.strip.label}
      </li>
      {t.strip.items.map((s) => (
        <li key={s} className="v" lang={/[a-z]/i.test(s) ? 'en' : undefined}>
          {s}
        </li>
      ))}
    </ul>
  );
}

/** A section heading: the two-tone line and, when there is one, its paragraph. No eyebrow. */
function Head({ title, lead, id }: { title: SiteDict['industries']['title']; lead?: string; id: string }) {
  return (
    <div className="head">
      <h2 id={id} data-reveal>
        <Rich value={title} />
      </h2>
      {lead && <p className="lead">{lead}</p>}
    </div>
  );
}

/** "Good first agent: supplier email · 3-week pilot" reads as a label and its two facts. */
function FirstAgent({ value }: { value: string }) {
  const [lead, ...rest] = splitParts(value);
  const colon = lead.search(/[:：]/);
  const label = colon >= 0 ? lead.slice(0, colon + 1) : '';
  const first = colon >= 0 ? lead.slice(colon + 1).trim() : lead;
  return (
    <div className="first">
      {label && <span>{label}</span>}
      <ul className="parts">
        <li>
          <b>{first}</b>
        </li>
        {rest.map((r) => (
          <li key={r}>{r}</li>
        ))}
      </ul>
    </div>
  );
}

export function Industries({ t }: Props) {
  const s = t.industries;
  return (
    <section className="s" id="industries" aria-labelledby="ind-title">
      <div className="wrap">
        <Head id="ind-title" title={s.title} lead={s.lead} />
        <ul className="ind">
          {s.items.map((it) => (
            <li key={it.key} data-reveal>
              <div className="who">
                <h3>{it.title}</h3>
                {it.focus && <span className="tag">{s.focus}</span>}
                <p className="sub">{it.sub}</p>
              </div>
              <ul className="rule-list">
                {it.items.map((li) => (
                  <li key={li}>{li}</li>
                ))}
              </ul>
              <FirstAgent value={it.first} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function RunSection({ t }: Props) {
  const s = t.run;
  return (
    <section className="s" id="run" aria-labelledby="run-title">
      <div className="wrap run">
        <Head id="run-title" title={s.title} lead={s.lead} />
        <AgentRun t={s} />
      </div>
    </section>
  );
}

export function Build({ t }: Props) {
  const s = t.build;
  return (
    <section className="s" id="build" aria-labelledby="build-title">
      <div className="wrap">
        <Head id="build-title" title={s.title} />
        <div className="tiles">
          {s.tiles.map((tile, i) => (
            <div key={tile.title} data-reveal>
              {isIconName(tile.icon) && <PixelIcon name={tile.icon} treatment="grad" gid={`build-ic-${i}`} />}
              <h3>{tile.title}</h3>
              <p>{tile.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Security({ t }: Props) {
  const s = t.security;
  const f = s.flow;
  return (
    <section className="s sec" id="security" aria-labelledby="sec-title">
      <div className="wrap">
        <div className="sec-top">
          <Head id="sec-title" title={s.title} lead={s.lead} />
          <VaultFigure labelledBy="sec-title" />
        </div>
        <ol className="flow" aria-label={f.label}>
          <li className="node" data-reveal>
            <PixelIcon name="buildings" />
            <h3>{f.systems.title}</h3>
            <ul className="chips">
              {f.systems.chips.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </li>
          <li className="node core" data-reveal>
            <PixelIcon name="server" treatment="grad" gid="flow-core" />
            <h3>{f.core.title}</h3>
            <ul className="chips">
              {f.core.chips.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
            <p>{f.core.note}</p>
          </li>
          <li className="node" data-reveal>
            <PixelIcon name="users" />
            <h3>{f.people.title}</h3>
            <ul className="chips">
              {f.people.chips.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </li>
        </ol>
        <div className="ctrl">
          {s.controls.map((c) => (
            <div key={c.title} data-reveal>
              <h3>{c.title}</h3>
              <p>{c.body}</p>
            </div>
          ))}
        </div>
        <div className="review">
          <p>{s.review}</p>
          <BookLink className="btn" href={bookHref(t, 'security')} data-umami-event="cta-briefing" data-umami-event-place="security">
            {s.reviewCta}
          </BookLink>
        </div>
      </div>
    </section>
  );
}

export function How({ t }: Props) {
  const s = t.how;
  return (
    <section className="s" id="how" aria-labelledby="how-title">
      <div className="wrap">
        <Head id="how-title" title={s.title} />
        <ol className="steps" id="how-steps">
          {s.steps.map((st, i) => (
            <li key={st.n} className="step" data-reveal>
              {/* Decoration: the step's own field of modules (StepFields draws it). */}
              <div className="sf" aria-hidden="true">
                <canvas data-field={FIELD_KINDS[i % FIELD_KINDS.length]} />
              </div>
              <span className="num" aria-hidden="true">
                {st.n}
              </span>
              <h3>{st.title}</h3>
              <p>{st.body}</p>
              <Parts value={st.meta} className="t" />
            </li>
          ))}
        </ol>
        <StepFields listId="how-steps" />
      </div>
    </section>
  );
}

export function Faq({ t }: Props) {
  const s = t.faq;
  return (
    <section className="s" id="faq" aria-labelledby="faq-title">
      <div className="wrap">
        <Head id="faq-title" title={s.title} />
        <div className="faq">
          {s.items.map((it) => (
            <details key={it.q}>
              <summary>{it.q}</summary>
              <p className="a">{it.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export { bookHref };
