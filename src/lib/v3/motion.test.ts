import { describe, expect, it } from 'vitest';
import { SYMBOL_CELLS } from './brand';
import {
  FIELD_KINDS,
  MODULE,
  bandProgress,
  clamp01,
  coverAmount,
  easeOutQuart,
  fieldModules,
  formatCount,
  parseCount,
  seeded,
  stepFill,
  stickyTop,
  wordLight,
} from './motion';

describe('clamp01 and easing', () => {
  it('keeps values between 0 and 1', () => {
    expect(clamp01(-2)).toBe(0);
    expect(clamp01(0.4)).toBe(0.4);
    expect(clamp01(3)).toBe(1);
  });
  it('eases out from 0 to 1 and never overshoots', () => {
    expect(easeOutQuart(0)).toBe(0);
    expect(easeOutQuart(1)).toBe(1);
    expect(easeOutQuart(0.5)).toBeCloseTo(0.9375);
    expect(easeOutQuart(2)).toBe(1);
  });
});

describe('bandProgress', () => {
  const vh = 1000;
  it('is 0 before the top reaches 85% of the window', () => {
    expect(bandProgress(900, 400, vh)).toBe(0);
    expect(bandProgress(850, 400, vh)).toBe(0);
  });
  it('is 1 once the bottom has risen to 45% of the window', () => {
    expect(bandProgress(50, 400, vh)).toBe(1);
    expect(bandProgress(-500, 400, vh)).toBe(1);
  });
  it('is linear in between', () => {
    // from 850 to 50: halfway is 450
    expect(bandProgress(450, 400, vh)).toBeCloseTo(0.5);
  });
  it('treats a negative height as zero and survives a band that is already passed', () => {
    // No height: the band runs from 850 down to 450, so 650 is halfway.
    expect(bandProgress(650, -20, vh)).toBeCloseTo(0.5);
    expect(bandProgress(100, 0, vh, 0.2, 0.5)).toBe(1);
    expect(bandProgress(900, 0, vh, 0.2, 0.5)).toBe(0);
  });
});

describe('stepFill', () => {
  it('fills the steps one after another', () => {
    expect([0, 1, 2, 3].map((i) => stepFill(0, i, 4))).toEqual([0, 0, 0, 0]);
    expect([0, 1, 2, 3].map((i) => stepFill(0.5, i, 4))).toEqual([1, 1, 0, 0]);
    expect(stepFill(0.375, 1, 4)).toBeCloseTo(0.5);
    expect([0, 1, 2, 3].map((i) => stepFill(1, i, 4))).toEqual([1, 1, 1, 1]);
  });
  it('shows a list with no steps as full and ignores progress out of range', () => {
    expect(stepFill(0.3, 0, 0)).toBe(1);
    expect(stepFill(7, 3, 4)).toBe(1);
    expect(stepFill(-1, 0, 4)).toBe(0);
  });
});

describe('wordLight', () => {
  it('lights the first word first and the last word last', () => {
    expect(wordLight(0, 0, 10)).toBe(0);
    expect(wordLight(1, 9, 10)).toBe(1);
    const mid = Array.from({ length: 10 }, (_, i) => wordLight(0.5, i, 10));
    for (let i = 1; i < mid.length; i += 1) expect(mid[i]).toBeLessThanOrEqual(mid[i - 1]);
    expect(mid[0]).toBe(1);
    expect(mid[9]).toBe(0);
  });
  it('lights everything for an empty quote', () => {
    expect(wordLight(0, 0, 0)).toBe(1);
  });
});

describe('stickyTop and coverAmount', () => {
  it('sticks a short card under the nav, a little lower for each card', () => {
    expect(stickyTop(900, 500, 92, 0)).toBe(92);
    expect(stickyTop(900, 500, 92, 1)).toBe(106);
  });
  it('lifts a tall card so its foot is read before it sticks', () => {
    expect(stickyTop(900, 840, 92, 0)).toBe(36);
    expect(stickyTop(700, 900, 92, 0)).toBe(-224);
  });
  it('covers from 0 to 1 as the next card climbs a card height', () => {
    expect(coverAmount(700, 92, 600)).toBe(0);
    expect(coverAmount(392, 92, 600)).toBeCloseTo(0.5);
    expect(coverAmount(92, 92, 600)).toBe(1);
    expect(coverAmount(10, 92, 600)).toBe(1);
    expect(coverAmount(10, 92, 0)).toBe(0);
  });
});

describe('parseCount and formatCount', () => {
  it('counts plain figures and figures with symbols', () => {
    expect(parseCount('575')).toEqual({ prefix: '', n: 575, decimals: 0, suffix: '' });
    expect(parseCount('38%')).toEqual({ prefix: '', n: 38, decimals: 0, suffix: '%' });
    expect(parseCount('+12')).toEqual({ prefix: '+', n: 12, decimals: 0, suffix: '' });
    expect(parseCount(' 2.5x ')).toBeNull();
    expect(parseCount('2.5')).toEqual({ prefix: '', n: 2.5, decimals: 1, suffix: '' });
  });
  it('leaves words alone', () => {
    expect(parseCount('1st')).toBeNull();
    expect(parseCount('الأول')).toBeNull();
    expect(parseCount('')).toBeNull();
    expect(parseCount('١٢')).toBeNull();
  });
  it('starts at zero and lands on the exact value', () => {
    const p = parseCount('113')!;
    expect(formatCount(p, 0)).toBe('0');
    expect(formatCount(p, 1)).toBe('113');
    expect(Number(formatCount(p, 0.5))).toBeGreaterThan(56);
    const q = parseCount('2.5')!;
    expect(formatCount(q, 1)).toBe('2.5');
  });
});

describe('fieldModules', () => {
  it('keeps the same number of modules for a kind at every moment', () => {
    for (const kind of FIELD_KINDS) {
      expect(fieldModules(kind, 0).length).toBe(fieldModules(kind, 12.3).length);
    }
  });
  it('keeps every module inside the square', () => {
    for (const kind of FIELD_KINDS) {
      for (const t of [0, 1.7, 40]) {
        for (const m of fieldModules(kind, t)) {
          expect(m.x - MODULE / 2).toBeGreaterThanOrEqual(-1e-9);
          expect(m.x + MODULE / 2).toBeLessThanOrEqual(1 + 1e-9);
          expect(m.y - MODULE / 2).toBeGreaterThanOrEqual(-1e-9);
          expect(m.y + MODULE / 2).toBeLessThanOrEqual(1 + 1e-9);
          expect(m.s).toBeGreaterThan(0);
          expect(m.s).toBeLessThanOrEqual(1);
          expect(m.a).toBeGreaterThan(0);
          expect(m.a).toBeLessThanOrEqual(1);
        }
      }
    }
  });
  it('has exactly one rose module per field, the signal', () => {
    for (const kind of FIELD_KINDS) {
      expect(fieldModules(kind, 3).filter((m) => m.color === '#EF3A78').length).toBe(1);
    }
  });
  it('builds the symbol from its own cells, not mirrored', () => {
    const sym = fieldModules('symbol', 0);
    expect(sym.length).toBe(SYMBOL_CELLS.length);
    // The dot (cell 0,0) is top-left of the stem, left of every other module in its column span.
    expect(sym[0].x).toBe(Math.min(...sym.map((m) => m.x)));
    expect(sym[0].y).toBe(Math.min(...sym.map((m) => m.y)));
  });
  it('draws the same cloud on every visit', () => {
    expect(fieldModules('cloud', 1)).toEqual(fieldModules('cloud', 1));
    const a = seeded(3);
    const b = seeded(3);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });
});
