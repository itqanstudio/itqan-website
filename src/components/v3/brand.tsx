import type { ReactNode } from 'react';
import { DUSK_STOPS, ICONS, INK, BONE, ROSE, SYMBOL_RECTS, type IconName } from '@/lib/v3/brand';
import type { Heading } from '@/content/v3/types';

/*
 * Gradient ids must be unique per document. They are passed in by the caller
 * instead of generated, so a server render and a client hydration always agree.
 */

interface SymbolProps {
  gid: string;
  /**
   * dusk: the full-colour symbol. bone: one colour on dark, rose dot.
   * ink: one colour on light grounds, rose dot. ink-mono: all ink, dot included,
   * for rose and dusk grounds where a rose dot would vanish.
   */
  tone?: 'dusk' | 'bone' | 'ink' | 'ink-mono';
  title?: string;
  className?: string;
}

const TONE_FILL: Record<Exclude<NonNullable<SymbolProps['tone']>, 'dusk'>, string> = { bone: BONE, ink: INK, 'ink-mono': INK };

export function Symbol({ gid, tone = 'dusk', title, className }: SymbolProps) {
  const fill = tone === 'dusk' ? `url(#${gid})` : TONE_FILL[tone];
  const dot = tone === 'ink-mono' ? INK : ROSE;
  return (
    <svg
      viewBox="0 0 10 12"
      xmlns="http://www.w3.org/2000/svg"
      shapeRendering="crispEdges"
      className={className}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      {tone === 'dusk' && (
        <defs>
          <radialGradient id={gid} cx="0" cy="12" r="13.4" gradientUnits="userSpaceOnUse">
            {DUSK_STOPS.map(([offset, color]) => (
              <stop key={offset} offset={offset} stopColor={color} />
            ))}
          </radialGradient>
        </defs>
      )}
      {SYMBOL_RECTS.map(([x, y, w], i) => (
        <rect key={`${x}-${y}`} x={x} y={y} width={w} height={1} fill={i === 0 ? dot : fill} />
      ))}
    </svg>
  );
}

/** The lowercase wordmark. The i is drawn: a stem and a square rose tittle. */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={`wm ${className ?? ''}`} aria-hidden="true">
      <b className="ii" />
      tqan
    </span>
  );
}

interface LockupProps {
  gid: string;
  lang: 'en' | 'ar';
  className?: string;
  tone?: SymbolProps['tone'];
}

/** Symbol plus name. In Arabic the name is إتقان, and the symbol still never mirrors. */
export function Lockup({ gid, lang, className, tone = 'dusk' }: LockupProps) {
  return (
    <span className={`lock ${tone === 'ink-mono' ? 'mono' : ''} ${className ?? ''}`}>
      <span className="sym">
        <Symbol gid={gid} tone={tone} />
      </span>
      {lang === 'ar' ? (
        <span className="wm-ar" aria-hidden="true">
          إتقان
        </span>
      ) : (
        <Wordmark />
      )}
    </span>
  );
}

interface PixelIconProps {
  name: IconName;
  gid?: string;
  /** tile: ink glyph on a dusk tile. grad: dusk glyph. line: bone glyph. */
  treatment?: 'tile' | 'grad' | 'line';
  className?: string;
}

export function PixelIcon({ name, gid, treatment = 'line', className }: PixelIconProps) {
  const grad = treatment === 'grad' && gid;
  const fill = treatment === 'tile' ? INK : grad ? `url(#${gid})` : BONE;
  const svg = (
    <svg
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
      className={treatment === 'tile' ? undefined : className}
    >
      {grad && (
        <defs>
          <linearGradient id={gid} x1="0" y1="24" x2="24" y2="0" gradientUnits="userSpaceOnUse">
            {DUSK_STOPS.map(([offset, color]) => (
              <stop key={offset} offset={offset} stopColor={color} />
            ))}
          </linearGradient>
        </defs>
      )}
      {ICONS[name].map((d) => (
        <path key={d} d={d} fill={fill} />
      ))}
    </svg>
  );
  if (treatment !== 'tile') return svg;
  return <span className={`ic-tile ${className ?? ''}`}>{svg}</span>;
}

/** [before, highlighted, after]: the highlight renders in the dusk gradient. */
export function Rich({ value }: { value: Heading }): ReactNode {
  const [before, highlight, after] = value;
  return (
    <>
      {before}
      <span className="g">{highlight}</span>
      {after}
    </>
  );
}

/** The separator the copy uses between short facts. Copy keeps it; the page never shows it. */
const PART_SEPARATOR = ' · ';

/** Splits a run of short facts ("3 weeks · fixed price") into its parts. */
export function splitParts(value: string): string[] {
  return value.split(PART_SEPARATOR).filter((part) => part.length > 0);
}

/**
 * A run of short facts set side by side with a hairline between them, never joined by dots.
 * `as="span"` keeps it inline inside a heading or a paragraph.
 */
export function Parts({ value, className, as = 'ul' }: { value: string; className?: string; as?: 'ul' | 'span' }): ReactNode {
  const parts = splitParts(value);
  const cls = className ? `parts ${className}` : 'parts';
  if (as === 'span') {
    return (
      <span className={cls}>
        {parts.map((p, i) => (
          <span key={`${i}-${p}`}>{p}</span>
        ))}
      </span>
    );
  }
  return (
    <ul className={cls}>
      {parts.map((p, i) => (
        <li key={`${i}-${p}`}>{p}</li>
      ))}
    </ul>
  );
}

/** A small chevron for icon-only paging buttons; it turns around in right-to-left layouts. */
export function Chevron({ back = false }: { back?: boolean }) {
  return (
    <svg className={back ? 'chev back' : 'chev'} width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" focusable="false">
      <path d="M5 2.5 9.5 7 5 11.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
