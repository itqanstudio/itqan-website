'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { AnimatePresence, motion, useDragControls, useReducedMotion, type PanInfo } from 'framer-motion';
import type { SiteDict } from '@/content/v3/types';
import { counterpartPath } from '@/lib/v3/seo';
import { BookLink } from './BookLink';
import { Lockup } from './brand';

interface NavProps {
  t: SiteDict['nav'];
  lang: SiteDict['lang'];
}

const SPRING = { type: 'spring', stiffness: 420, damping: 40 } as const;

/** How small the sheet is when it leaves, and returns to, the Menu button. */
const SHEET_FROM = { scale: 0.4, opacity: 0 } as const;

/** A point in the sheet's own box, in pixels. The sheet starts at the screen's top left corner. */
interface Point {
  x: number;
  y: number;
}

export function Nav({ t, lang }: NavProps) {
  const pathname = usePathname() ?? '/';
  const [open, setOpen] = useState(false);
  // Where the Menu button's centre is: the sheet grows out of that point and closes back into it.
  const [origin, setOrigin] = useState<Point | null>(null);
  const reduce = useReducedMotion();
  // The sheet is dragged from its header and handle only, so its list still scrolls by touch.
  const dragControls = useDragControls();
  const startDrag = (e: ReactPointerEvent) => {
    if (!reduce) dragControls.start(e);
  };
  const buttonRef = useRef<HTMLButtonElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const home = lang === 'en' ? '/' : '/ar';
  const bookHref = lang === 'en' ? '/book' : '/ar/book';
  const other = counterpartPath(pathname, lang);

  // Measured on the way in and again on the way out: the screen may have turned in between.
  const measureOrigin = useCallback(() => {
    const rect = buttonRef.current?.getBoundingClientRect();
    setOrigin(rect && rect.width > 0 ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 } : null);
  }, []);

  const close = useCallback(() => {
    measureOrigin();
    setOpen(false);
    buttonRef.current?.focus();
  }, [measureOrigin]);

  const openMenu = () => {
    measureOrigin();
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    sheetRef.current?.querySelector<HTMLElement>('a, button')?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
      if (e.key !== 'Tab' || !sheetRef.current) return;
      const items = sheetRef.current.querySelectorAll<HTMLElement>('a, button');
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener('keydown', onKey);
    };
  }, [open, close]);

  // Close when the route changes (a link inside the sheet was followed).
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  /* On the home page the bar marks the section being read: the section that crosses a thin band
     just above the middle of the window. A section with no link of its own (the hero, How) clears
     the mark rather than leaving the last one lit. Other pages mark nothing. */
  const [current, setCurrent] = useState<string | null>(null);
  useEffect(() => {
    setCurrent(null);
    if (pathname !== home) return;
    const linked = new Set(t.links.map((l) => l.href.split('#')[1]).filter(Boolean));
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          const id = e.target.id;
          setCurrent((prev) => {
            if (e.isIntersecting) return linked.has(id) ? id : null;
            return prev === id ? null : prev;
          });
        });
      },
      { rootMargin: '-45% 0px -50% 0px' },
    );
    // The home page's sections may land a frame after the route changes: look again until they are there.
    let raf = 0;
    let tries = 0;
    const watch = () => {
      const sections = document.querySelectorAll<HTMLElement>('main section');
      if (sections.length) sections.forEach((s) => io.observe(s));
      else if ((tries += 1) < 30) raf = requestAnimationFrame(watch);
    };
    watch();
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [pathname, home, t.links]);

  /* The sheet grows out of the Menu button and closes back into it (carry rule 4); its own close
     button sits where the Menu button is. It is dragged up to dismiss: it follows the finger, and
     the release velocity decides, so a fast short flick closes it like a long slow pull. */
  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y < -80 || info.velocity.y < -500) close();
  };

  return (
    <>
      <a className="skip" href="#main">
        {t.skip}
      </a>
      <nav className="n" aria-label={lang === 'en' ? 'Main' : 'الرئيسية'}>
        <div className="wrap">
          <Link className="home" href={home} aria-label={t.home}>
            <Lockup gid={`nav-sym-${lang}`} lang={lang} />
          </Link>
          <div className="links">
            {t.links.map((l) => {
              const on = current !== null && l.href.split('#')[1] === current;
              return (
                <a key={l.href} href={l.href} className={on ? 'on' : undefined} aria-current={on ? 'location' : undefined}>
                  {l.label}
                </a>
              );
            })}
          </div>
          <span className="sp" />
          <a className="lang" href={other} lang={lang === 'en' ? 'ar' : 'en'} hrefLang={lang === 'en' ? 'ar' : 'en'} aria-label={t.switchLabel}>
            {t.switchTo}
          </a>
          <BookLink className="btn pri nav-cta" href={bookHref} data-umami-event="cta-briefing" data-umami-event-place="nav">
            {t.cta}
          </BookLink>
          <button
            ref={buttonRef}
            type="button"
            className="menu-btn"
            aria-expanded={open}
            aria-controls={open ? "v3-menu" : undefined}
            onClick={openMenu}
          >
            <span className="bars" aria-hidden="true">
              <i />
              <i />
            </span>
            <span className="menu-label">{t.menu}</span>
          </button>
        </div>
      </nav>
      <AnimatePresence>
        {open && (
          <>
            <motion.div
              key="back"
              className="sheet-back"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={reduce ? { duration: 0 } : { duration: 0.2 }}
              onClick={close}
            />
            <motion.div
              key="sheet"
              id="v3-menu"
              ref={sheetRef}
              className="sheet"
              role="dialog"
              aria-modal="true"
              aria-label={t.menu}
              initial={reduce ? false : SHEET_FROM}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={reduce ? { opacity: 0 } : SHEET_FROM}
              transition={reduce ? { duration: 0 } : SPRING}
              drag={reduce ? false : 'y'}
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0.9, bottom: 0.08 }}
              dragMomentum={false}
              dragControls={dragControls}
              dragListener={false}
              // The scale runs from the Menu button; with no measurement, from the top edge's middle.
              style={{ touchAction: 'pan-y', originX: origin ? `${origin.x}px` : 0.5, originY: origin ? `${origin.y}px` : 0 }}
              onDragEnd={onDragEnd}
            >
              <div className="top" onPointerDown={startDrag}>
                <Link className="home" href={home} aria-label={t.home} onClick={close}>
                  <Lockup gid={`sheet-sym-${lang}`} lang={lang} />
                </Link>
                <button type="button" className="menu-btn" onClick={close} aria-label={t.close}>
                  ✕
                </button>
              </div>
              <ul>
                {t.links.map((l) => (
                  <li key={l.href}>
                    <a href={l.href} onClick={() => setOpen(false)}>
                      {l.label}
                    </a>
                  </li>
                ))}
              </ul>
              <div className="btns">
                <BookLink carry={false} className="btn pri" href={bookHref} data-umami-event="cta-briefing" data-umami-event-place="nav" onClick={() => setOpen(false)}>
                  {t.cta}
                </BookLink>
                <a className="btn" href={other} lang={lang === 'en' ? 'ar' : 'en'} hrefLang={lang === 'en' ? 'ar' : 'en'}>
                  {t.switchTo}
                </a>
              </div>
              <span className="grab" aria-hidden="true" onPointerDown={startDrag} />
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
