/**
 * Carry, don't cut, for the work cards (rule: a tapped card grows into the page it opens, and Back
 * shrinks the page to where the card was).
 *
 * The home page and the case pages are separate documents joined by plain links, so the browser's
 * cross-document view transitions do the move with no script: both pages opt in (they import
 * `src/styles/v3/carry-opt-in.css`, which has to reach the <head>: the browser reads the opt-in
 * before it first draws the page, and a style tag in the body arrives too late) and
 * the card's picture and title share a name with the case page's hero picture and heading. The
 * browser's own Back and Forward are carried too, at the scroll position the home page had.
 * Chrome 126, Safari 18.2; other browsers load the page as before.
 */

/**
 * The name a pressed "Book a briefing" button shares with the booking page's panel
 * (BookLink.tsx names the button, book.css names the panel), so the button grows into the panel.
 */
export const BOOK_CARRY_NAME = 'book-cta';

interface ClickLike {
  button: number;
  metaKey: boolean;
  ctrlKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
}

/** A plain left click: the page itself is about to change, not a new tab or a download. */
export function isPlainClick(event: ClickLike): boolean {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

/**
 * True when a link leads to the page that is already open (another query or hash of it). The
 * booking page's own "Book a briefing" button must not take the shared name: the panel on that same
 * page holds it, and two holders of one name cancel the browser's transition.
 */
export function leadsToThisPage(href: string, currentUrl: string): boolean {
  try {
    const target = new URL(href, currentUrl);
    const current = new URL(currentUrl);
    return target.origin === current.origin && target.pathname.replace(/\/$/, '') === current.pathname.replace(/\/$/, '');
  } catch {
    return false;
  }
}

export type CarryPart = 'image' | 'title';

/** The name one case's picture or title carries on both pages. Unique per page: one name per slug. */
export function caseCarryName(slug: string, part: CarryPart): string {
  return `case-${slug}-${part}`;
}

/** The id of a case's card on the home page, so a link back can land on the card itself. */
export function caseCardId(slug: string): string {
  return `case-${slug}`;
}

/** Where "back" goes from a case page when the visitor did not come from the home page: the card. */
export function caseCardHref(lang: 'en' | 'ar', slug: string): string {
  return `${lang === 'en' ? '/' : '/ar'}#${caseCardId(slug)}`;
}

/** The home page's path in a language. */
export function homePath(lang: 'en' | 'ar'): string {
  return lang === 'en' ? '/' : '/ar';
}

/**
 * True when stepping back in history lands on the home page, so "back" can be a real Back: the
 * browser then restores the scroll position and the hero shrinks into the card where it was.
 * `previousUrl` is the history entry before this one when the browser can tell (Navigation API:
 * a URL, or null when there is none); when it cannot (undefined), the page that linked here
 * (`referrer`) stands in, which is right as long as every way into a case page is a full page load.
 * The referrer alone is not enough: a card opened in a new tab has the home page as its referrer and
 * nothing to go back to, so that fallback also needs more than one entry in this tab's history.
 */
export function cameFromHome(
  previousUrl: string | null | undefined,
  referrer: string,
  origin: string,
  home: string,
  historyLength: number,
): boolean {
  // Null is an answer (this is the first entry: there is nothing to go back to); undefined is not.
  if (previousUrl === null) return false;
  if (previousUrl === undefined && historyLength <= 1) return false;
  const from = previousUrl ?? referrer;
  if (!from) return false;
  try {
    const url = new URL(from, origin);
    return url.origin === origin && url.pathname.replace(/\/$/, '') === home.replace(/\/$/, '');
  } catch {
    return false;
  }
}
