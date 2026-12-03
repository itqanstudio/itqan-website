'use client';

import { useEffect, useRef, type AnchorHTMLAttributes, type MouseEvent, type ReactNode } from 'react';
import { BOOK_CARRY_NAME, isPlainClick, leadsToThisPage } from '@/lib/v3/carry';

interface BookLinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  href: string;
  children: ReactNode;
  /** False for a button that is on its way out as it is pressed (the phone menu's): it then loads the page plainly. */
  carry?: boolean;
}

const NAME_PROPERTY = 'view-transition-name';
/** Marks every button that can take the shared name, so a press can take it off the others first. */
const CARRY_ATTRIBUTE = 'data-book-carry';

function transitionOf(event: Event): { finished: Promise<unknown> } | null {
  const transition = (event as Event & { viewTransition?: { finished: Promise<unknown> } | null }).viewTransition;
  return transition ?? null;
}

/**
 * A "Book a briefing" button that grows into the booking page (carry, don't cut).
 *
 * It is a plain link, so the browser's cross-document view transition does the move: pressing it
 * names this one button, the booking page's panel carries the same name (book.css), and the
 * browser's Back shrinks the panel into the button again, since the page comes back from the
 * history cache with the name still on it. Once the page is shown again the name is taken off, so
 * a later move to a case page does not drag this button along. With reduced motion nobody opts in
 * (carry-opt-in.css) and the link is an ordinary page load.
 */
export function BookLink({ href, children, carry = true, onClick, ...rest }: BookLinkProps) {
  const ref = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    if (!carry) return;
    const clear = () => ref.current?.style.removeProperty(NAME_PROPERTY);
    const onReveal = (event: Event) => {
      if (!ref.current?.style.getPropertyValue(NAME_PROPERTY)) return;
      const transition = transitionOf(event);
      if (transition) void transition.finished.then(clear, clear);
      else clear();
    };
    // A page that comes back from the history cache in a browser without `pagereveal` still lets go.
    const onShow = (event: PageTransitionEvent) => {
      if (event.persisted && !('onpagereveal' in window)) clear();
    };
    window.addEventListener('pagereveal', onReveal);
    window.addEventListener('pageshow', onShow);
    return () => {
      window.removeEventListener('pagereveal', onReveal);
      window.removeEventListener('pageshow', onShow);
    };
  }, [carry]);

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    if (!carry || event.defaultPrevented || !isPlainClick(event)) return;
    // A link that opens elsewhere or downloads leaves this page where it is: nothing to carry.
    const { target, download } = event.currentTarget;
    if ((target && target !== '_self') || download) return;
    if (leadsToThisPage(href, window.location.href)) return;
    // One holder at a time: two buttons with the same name cancel the browser's transition.
    for (const other of document.querySelectorAll<HTMLElement>(`[${CARRY_ATTRIBUTE}]`)) other.style.removeProperty(NAME_PROPERTY);
    event.currentTarget.style.setProperty(NAME_PROPERTY, BOOK_CARRY_NAME);
  };

  return (
    <a ref={ref} href={href} onClick={handleClick} {...(carry ? { [CARRY_ATTRIBUTE]: '' } : {})} {...rest}>
      {children}
    </a>
  );
}
