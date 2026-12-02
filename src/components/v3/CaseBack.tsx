'use client';

import type { MouseEvent, ReactNode } from 'react';
import { cameFromHome, caseCardHref, homePath } from '@/lib/v3/carry';

interface NavigationLike {
  currentEntry?: { index: number } | null;
  entries?: () => ReadonlyArray<{ url: string | null }>;
}

/** The history entry before this one, where the browser can tell (Chrome 102, Safari 26.2, Firefox 147). */
function previousEntryUrl(): string | null | undefined {
  const nav = (window as unknown as { navigation?: NavigationLike }).navigation;
  const index = nav?.currentEntry?.index;
  if (!nav?.entries || index === undefined || index === null) return undefined;
  return index > 0 ? (nav.entries()[index - 1]?.url ?? null) : null;
}

/**
 * If going back has not left the page by then, the link is followed instead. Long enough that a
 * slow reload of the home page is never cut short by it.
 */
const BACK_GRACE_MS = 1500;

/**
 * The case page's way back to the work cards. A visitor who came from the home page goes back in
 * history, so the home page returns at the scroll position it had and the hero shrinks into the
 * card it grew from. Anyone else (a shared link, a search result) follows the link, which lands on
 * the card. A modified click keeps its usual meaning. If history turns out to have nowhere to go, the
 * link is followed after a moment, so the press is never dead.
 */
export function CaseBack({ lang, slug, children }: { lang: 'en' | 'ar'; slug: string; children: ReactNode }) {
  const href = caseCardHref(lang, slug);
  const onClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (!cameFromHome(previousEntryUrl(), document.referrer, window.location.origin, homePath(lang), window.history.length)) return;
    event.preventDefault();
    const here = window.location.href;
    const fallback = window.setTimeout(() => {
      if (window.location.href === here) window.location.assign(href);
    }, BACK_GRACE_MS);
    // Leaving cancels it, so a page kept for the Forward button does not act on it when it returns.
    window.addEventListener('pagehide', () => window.clearTimeout(fallback), { once: true });
    window.history.back();
  };
  return (
    <a href={href} onClick={onClick}>
      {children}
    </a>
  );
}
