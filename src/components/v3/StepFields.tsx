'use client';

import { useEffect } from 'react';
import { FIELD_KINDS, MODULE, bandProgress, clamp01, fieldModules, stepFill, type FieldKind } from '@/lib/v3/motion';
import { ROSE } from '@/lib/v3/brand';

const STIFFNESS = 170;
const DAMPING = 18;
/** The four fields gather one after another, this far apart. */
const STAGGER_MS = 180;
/** How far the pointer parts the modules, in screen pixels. */
const REACH = 70;
/** Before a field gathers, its loose modules are this faint. */
const LOOSE_ALPHA = 0.3;

interface Dot {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

interface Pointer {
  x: number;
  y: number;
  vx: number;
  vy: number;
  t: number;
}

interface Field {
  cv: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  kind: FieldKind;
  w: number;
  h: number;
  side: number;
  ox: number;
  oy: number;
  dots: Dot[];
  /** When this field starts to gather (performance.now), or Infinity until the list is seen. */
  at: number;
  /** Reduced motion: the shape is held at its first moment. */
  frozen: boolean;
  ptr: Pointer;
}

const isKind = (v: string | undefined): v is FieldKind => FIELD_KINDS.includes(v as FieldKind);
const away = (): Pointer => ({ x: -1e4, y: -1e4, vx: 0, vy: 0, t: 0 });

/** The time a field's shape is at: frozen at 0 until it gathers, then running. */
const shapeTime = (f: Field, now: number) => (!f.frozen && now > f.at ? (now - f.at) / 1000 : 0);

function layout(f: Field) {
  const r = f.cv.getBoundingClientRect();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  f.w = r.width;
  f.h = r.height;
  f.cv.width = Math.max(1, Math.round(f.w * dpr));
  f.cv.height = Math.max(1, Math.round(f.h * dpr));
  f.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  f.side = Math.min(f.w, f.h);
  f.ox = (f.w - f.side) / 2;
  f.oy = (f.h - f.side) / 2;
}

function scatter(f: Field) {
  f.dots = fieldModules(f.kind, 0).map(() => ({ x: Math.random() * f.w, y: Math.random() * f.h, vx: 0, vy: 0 }));
}

function settle(f: Field) {
  const mods = fieldModules(f.kind, 0);
  f.dots = mods.map((m) => ({ x: f.ox + m.x * f.side, y: f.oy + m.y * f.side, vx: 0, vy: 0 }));
  f.at = 0;
  f.frozen = true;
}

function draw(f: Field, now: number) {
  const { ctx } = f;
  const mods = fieldModules(f.kind, shapeTime(f, now));
  // A still field is fully gathered; checking the clock would leave it faint in the first 600 ms of a visit.
  const gathered = f.frozen ? 1 : clamp01((now - f.at) / 600);
  const unit = f.side * MODULE;
  ctx.clearRect(0, 0, f.w, f.h);
  // Lines from the pointer to the modules it is near: the field reaching for the hand.
  const reach = REACH * 1.3;
  ctx.strokeStyle = ROSE;
  ctx.lineWidth = 1;
  f.dots.forEach((d) => {
    const dist = Math.hypot(d.x - f.ptr.x, d.y - f.ptr.y);
    if (dist >= reach) return;
    ctx.globalAlpha = (1 - dist / reach) * 0.55;
    ctx.beginPath();
    ctx.moveTo(f.ptr.x, f.ptr.y);
    ctx.lineTo(d.x, d.y);
    ctx.stroke();
  });
  f.dots.forEach((d, i) => {
    const m = mods[i];
    const size = Math.max(1, unit * m.s - 1);
    ctx.globalAlpha = m.a * (LOOSE_ALPHA + (1 - LOOSE_ALPHA) * gathered);
    ctx.fillStyle = m.color;
    ctx.fillRect(Math.round(d.x - size / 2), Math.round(d.y - size / 2), Math.round(size), Math.round(size));
  });
  ctx.globalAlpha = 1;
}

/**
 * One spring step for every module, from where it is and how fast it is going. Returns whether any
 * module still moves (more than half a pixel away from home or faster than half a pixel a frame).
 */
function integrate(f: Field, now: number, dt: number): boolean {
  if (now < f.at) return true;
  const mods = fieldModules(f.kind, shapeTime(f, now));
  let moving = false;
  f.dots.forEach((d, i) => {
    const tx = f.ox + mods[i].x * f.side;
    const ty = f.oy + mods[i].y * f.side;
    let ax = -STIFFNESS * (d.x - tx) - DAMPING * d.vx;
    let ay = -STIFFNESS * (d.y - ty) - DAMPING * d.vy;
    const dx = d.x - f.ptr.x;
    const dy = d.y - f.ptr.y;
    const dist = Math.hypot(dx, dy);
    if (dist < REACH && dist > 0.01) {
      const k = 1 - dist / REACH;
      ax += (dx / dist) * k * 6000 + f.ptr.vx * k * 40;
      ay += (dy / dist) * k * 6000 + f.ptr.vy * k * 40;
    }
    d.vx += ax * dt;
    d.vy += ay * dt;
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    if (Math.abs(d.vx) + Math.abs(d.vy) > 30 || Math.abs(d.x - tx) + Math.abs(d.y - ty) > 0.5) moving = true;
  });
  const decay = Math.pow(0.85, dt * 60);
  f.ptr.vx *= decay;
  f.ptr.vy *= decay;
  return moving;
}

/** The symbol holds still once gathered; the cloud, the grid and the rings move on their own clock. */
const livesOnItsOwn = (f: Field) => f.kind !== 'symbol';
const pointerAway = (f: Field) => f.ptr.t === 0;

/**
 * How we work: each step has a small field of square modules (a drifting cloud, a grid with a slow
 * wave, the Itqan symbol, three turning rings). When the list comes into view the fields gather one
 * after another; the pointer parts the modules with its own speed and draws rose lines to the ones it
 * is near. A rail over each step fills as the list is read. Every frame starts from where each module
 * is and how fast it moves, so the fields can be interrupted at any instant.
 * Reduced motion: the fields are drawn gathered and still, and every rail is full.
 * Off screen nothing is drawn. The canvases are decoration; the steps' text carries the meaning.
 */
export function StepFields({ listId }: { listId: string }) {
  useEffect(() => {
    const list = document.getElementById(listId);
    if (!list) return;
    const steps = Array.from(list.children).filter((el): el is HTMLElement => el instanceof HTMLElement);
    const rm = window.matchMedia('(prefers-reduced-motion: reduce)');
    const fields: Field[] = Array.from(list.querySelectorAll<HTMLCanvasElement>('canvas[data-field]')).flatMap((cv) => {
      const ctx = cv.getContext('2d');
      if (!ctx) return [];
      const kind = isKind(cv.dataset.field) ? cv.dataset.field : 'cloud';
      return [{ cv, ctx, kind, w: 0, h: 0, side: 0, ox: 0, oy: 0, dots: [], at: Infinity, frozen: false, ptr: away() }];
    });

    let raf = 0;
    let lastT = 0;
    let visible = false;
    let railRaf = 0;

    const rail = () => {
      railRaf = 0;
      const r = list.getBoundingClientRect();
      // The rails are full by the time the list's foot reaches 70% of the window, while it is still read.
      const p = rm.matches ? 1 : bandProgress(r.top, r.height, window.innerHeight, 0.9, 0.7);
      steps.forEach((li, i) => {
        const fill = stepFill(p, i, steps.length).toFixed(3);
        if (li.style.getPropertyValue('--fill') !== fill) li.style.setProperty('--fill', fill);
      });
    };
    const onScroll = () => {
      if (!railRaf && !rm.matches) railRaf = requestAnimationFrame(rail);
    };

    // A field at rest with nothing moving it is not redrawn: the canvas keeps its last frame.
    const resting = new WeakSet<Field>();
    const frame = (now: number) => {
      const dt = lastT ? Math.min(0.033, Math.max(0.001, (now - lastT) / 1000)) : 1 / 60;
      lastT = now;
      fields.forEach((f) => {
        if (resting.has(f) && pointerAway(f)) return;
        resting.delete(f);
        const moving = integrate(f, now, dt);
        draw(f, now);
        if (!moving && !livesOnItsOwn(f) && pointerAway(f) && now - f.at > 600) resting.add(f);
      });
      raf = visible && !rm.matches ? requestAnimationFrame(frame) : 0;
      if (!raf) lastT = 0;
    };
    const kick = () => {
      if (!raf && visible && !rm.matches) raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      lastT = 0;
    };
    const still = () => {
      stop();
      const now = performance.now();
      fields.forEach((f) => {
        settle(f);
        f.ptr = away();
        draw(f, now);
      });
    };

    fields.forEach((f) => {
      layout(f);
      if (rm.matches) settle(f);
      else scatter(f);
      draw(f, performance.now());
    });
    // The server draws every rail full. Set them now only while the list is still below the window, where
    // the change cannot be seen; a list already on screen keeps its rails until the first scroll.
    if (list.getBoundingClientRect().top > window.innerHeight) rail();

    // Keep drawing while any part of the list is on screen.
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      kick();
    });
    io.observe(list);
    // Each field gathers once, when it is itself well in view. Fields seen together (one row on a wide
    // screen) gather one after another; on a phone each gathers as it scrolls in.
    const seen = new IntersectionObserver(
      (entries) => {
        if (rm.matches) return;
        const now = performance.now();
        entries
          .filter((e) => e.isIntersecting)
          .forEach((e, i) => {
            const f = fields.find((x) => x.cv === e.target);
            if (f && f.at === Infinity) f.at = now + i * STAGGER_MS;
            seen.unobserve(e.target);
          });
        kick();
      },
      { threshold: 0.4 },
    );
    fields.forEach((f) => seen.observe(f.cv));

    const pointerOf = (f: Field) => (e: PointerEvent) => {
      if (rm.matches) return;
      const r = f.cv.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      const now = performance.now();
      const ms = Math.max(16, now - f.ptr.t);
      if (f.ptr.t) {
        f.ptr.vx = ((x - f.ptr.x) / ms) * 16;
        f.ptr.vy = ((y - f.ptr.y) / ms) * 16;
      }
      f.ptr.x = x;
      f.ptr.y = y;
      f.ptr.t = now;
      kick();
    };
    const handlers = fields.map((f) => {
      const move = pointerOf(f);
      const leave = () => {
        f.ptr = away();
      };
      f.cv.addEventListener('pointermove', move);
      f.cv.addEventListener('pointerleave', leave);
      return { f, move, leave };
    });

    const ro = new ResizeObserver(() => {
      const now = performance.now();
      fields.forEach((f) => {
        layout(f);
        if (rm.matches) settle(f);
        resting.delete(f);
        draw(f, now);
      });
      rail();
      kick();
    });
    fields.forEach((f) => ro.observe(f.cv));

    const onMotionPref = () => {
      if (rm.matches) still();
      else {
        // Back to motion: the fields stay gathered (the gather fade counts as done) and start living again.
        const now = performance.now();
        fields.forEach((f) => {
          f.at = now - 600;
          f.frozen = false;
          resting.delete(f);
        });
        kick();
      }
      rail();
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    rm.addEventListener('change', onMotionPref);
    return () => {
      stop();
      if (railRaf) cancelAnimationFrame(railRaf);
      io.disconnect();
      seen.disconnect();
      ro.disconnect();
      handlers.forEach(({ f, move, leave }) => {
        f.cv.removeEventListener('pointermove', move);
        f.cv.removeEventListener('pointerleave', leave);
      });
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      rm.removeEventListener('change', onMotionPref);
    };
  }, [listId]);

  return null;
}
