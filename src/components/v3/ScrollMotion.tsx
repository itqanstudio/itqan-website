'use client';

import { useEffect } from 'react';
import { bandProgress, coverAmount, formatCount, parseCount, stickyTop, wordLight, type CountParts } from '@/lib/v3/motion';

const COUNT_MS = 1400;
/** The stack needs the two-column cards; on one column a stacked card would hide most of itself. */
const STACK_QUERY = '(min-width: 901px)';

/** The page's zoom from 1600 px wide (site.css), so a measured screen length can be set back in CSS. */
const pageZoom = () => parseFloat(getComputedStyle(document.body).zoom) || 1;

/** Write a custom property only when it changes, so an idle scroll frame touches no style. */
function setVar(el: HTMLElement, name: string, value: string) {
  if (el.style.getPropertyValue(name) !== value) el.style.setProperty(name, value);
}

/** Is a box within one window height of the window? Work for anything further away waits. */
function near(r: DOMRect, vh: number) {
  return r.bottom > -vh && r.top < vh * 2;
}

interface Counter {
  el: HTMLElement;
  parts: CountParts;
  raf: number;
}

/** Figures that have counted once in this visit; a later setup (a motion setting toggled) leaves them be. */
const counted = new WeakSet<Element>();

/**
 * The case cards stick under the nav and the next one slides over; the covered one steps back.
 * Where each card sticks depends only on sizes, so it is measured on resize (and when a card's own
 * height changes, say a late font); each scroll frame only reads positions, then writes the cover.
 */
function stack(box: HTMLElement | null, wide: MediaQueryList) {
  const cards = box ? Array.from(box.querySelectorAll<HTMLElement>(':scope > .case')) : [];
  let tops: number[] = [];
  let heights: number[] = [];
  const on = () => !!box && cards.length > 1 && wide.matches;
  const clear = () => {
    box?.classList.remove('stack');
    tops = [];
    cards.forEach((c) => {
      c.style.removeProperty('--stick');
      c.style.removeProperty('--cover');
    });
  };
  const measure = () => {
    if (!box || !on()) return clear();
    const k = pageZoom();
    const vh = window.innerHeight;
    const nav = document.querySelector('nav.n')?.getBoundingClientRect().height ?? 68 * k;
    // offsetHeight is the layout height: unscaled by the step-back and unzoomed, hence the * k.
    heights = cards.map((c) => c.offsetHeight * k);
    tops = heights.map((h, i) => stickyTop(vh, h, nav + 24 * k, i, 14 * k, 24 * k));
    box.classList.add('stack');
    cards.forEach((c, i) => setVar(c, '--stick', `${(tops[i] / k).toFixed(2)}px`));
  };
  const update = () => {
    if (!box || !tops.length) return;
    if (!near(box.getBoundingClientRect(), window.innerHeight)) return;
    const nextTops = cards.map((c) => c.getBoundingClientRect().top);
    cards.forEach((c, i) => {
      const cover = i + 1 < cards.length ? coverAmount(nextTops[i + 1], tops[i], heights[i]) : 0;
      setVar(c, '--cover', cover.toFixed(3));
    });
  };
  return { measure, update, clear, cards };
}

/** The founder's note: its words light from dim to full, one after another, as it is read. */
function words(quote: HTMLElement | null) {
  const list = quote ? Array.from(quote.querySelectorAll<HTMLElement>('.w')) : [];
  const update = () => {
    if (!quote || !list.length) return;
    const r = quote.getBoundingClientRect();
    const vh = window.innerHeight;
    if (!near(r, vh)) return;
    const p = bandProgress(r.top, r.height, vh);
    list.forEach((w, i) => setVar(w, '--p', wordLight(p, i, list.length).toFixed(3)));
  };
  const clear = () => list.forEach((w) => w.style.removeProperty('--p'));
  return { update, clear };
}

/**
 * Figures count up once, the first time they are seen. Only figures still below the window when the
 * page opens: one already on screen keeps its value rather than flashing to zero. The page always
 * renders the real figure, so without script, or under reduced motion, nothing changes.
 */
function counters() {
  const vh = window.innerHeight;
  const list: Counter[] = Array.from(document.querySelectorAll<HTMLElement>('[data-count]')).flatMap((el) => {
    const parts = parseCount(el.dataset.count ?? '');
    if (!parts || counted.has(el) || el.getBoundingClientRect().top < vh) return [];
    return [{ el, parts, raf: 0 }];
  });
  const finish = (c: Counter) => {
    if (c.raf) cancelAnimationFrame(c.raf);
    c.raf = 0;
    c.el.textContent = formatCount(c.parts, 1);
  };
  const run = (c: Counter) => {
    counted.add(c.el);
    const t0 = performance.now();
    const tick = (now: number) => {
      const t = (now - t0) / COUNT_MS;
      c.el.textContent = formatCount(c.parts, t);
      c.raf = t < 1 ? requestAnimationFrame(tick) : 0;
    };
    c.raf = requestAnimationFrame(tick);
  };
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        const c = list.find((x) => x.el === e.target);
        if (c) run(c);
      });
    },
    { threshold: 0.6 },
  );
  list.forEach((c) => {
    c.el.textContent = formatCount(c.parts, 0);
    io.observe(c.el);
  });
  return () => {
    io.disconnect();
    list.forEach(finish);
  };
}

/**
 * Scroll motion for the home page below the How section (ideas studied on tangents.ventures, 4 Dec
 * 2026): the case cards stack, the founder's note lights word by word, the case figures count up.
 * One scroll listener, throttled to the frame. Under reduced motion none of it runs and the page is
 * exactly as the server rendered it; switching the setting mid-visit undoes it on the spot.
 */
export function ScrollMotion() {
  useEffect(() => {
    const rm = window.matchMedia('(prefers-reduced-motion: reduce)');
    const wide = window.matchMedia(STACK_QUERY);
    let teardown: () => void = () => {};

    const setup = () => {
      const s = stack(document.getElementById('cases'), wide);
      const w = words(document.querySelector<HTMLElement>('.note blockquote'));
      const stopCounters = counters();
      let raf = 0;
      const frame = () => {
        raf = 0;
        s.update();
        w.update();
      };
      const onScroll = () => {
        if (!raf) raf = requestAnimationFrame(frame);
      };
      const onResize = () => {
        s.measure();
        onScroll();
      };
      const ro = new ResizeObserver(onResize);
      s.cards.forEach((c) => ro.observe(c));
      s.measure();
      frame();
      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', onResize);
      wide.addEventListener('change', onResize);
      return () => {
        if (raf) cancelAnimationFrame(raf);
        ro.disconnect();
        window.removeEventListener('scroll', onScroll);
        window.removeEventListener('resize', onResize);
        wide.removeEventListener('change', onResize);
        stopCounters();
        s.clear();
        w.clear();
      };
    };

    const apply = () => {
      teardown();
      teardown = rm.matches ? () => {} : setup();
    };
    apply();
    rm.addEventListener('change', apply);
    return () => {
      rm.removeEventListener('change', apply);
      teardown();
    };
  }, []);

  return null;
}
