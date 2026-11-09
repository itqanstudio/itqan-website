import { describe, expect, it } from 'vitest';
import { auditCopy, placesLine } from './booking-audit';

describe('placesLine', () => {
  it('says how many places the round has before anyone has booked', () => {
    expect(placesLine(auditCopy.en, 5, 5)).toBe('Places in this round: 5');
    expect(placesLine(auditCopy.ar, 5, 5)).toBe('عدد الأماكن في هذه الجولة: 5');
  });

  it('reads right for a round of one or two places', () => {
    expect(placesLine(auditCopy.en, 1, 1)).toBe('Places in this round: 1');
    expect(placesLine(auditCopy.ar, 2, 2)).toBe('عدد الأماكن في هذه الجولة: 2');
  });

  it('keeps the places-left line once a place is taken', () => {
    expect(placesLine(auditCopy.en, 4, 5)).toBe('4 of 5 places left in this round');
    expect(placesLine(auditCopy.ar, 1, 5)).toBe('الأماكن المتبقية في هذه الجولة: 1 من 5');
  });

  it('follows the cap, not a fixed number', () => {
    expect(placesLine(auditCopy.en, 8, 8)).toBe('Places in this round: 8');
  });
});

describe('audit page copy', () => {
  it('has the three-step what-happens block in both languages', () => {
    for (const lang of ['en', 'ar'] as const) {
      expect(auditCopy[lang].whatHappens.heading.length).toBeGreaterThan(0);
      expect(auditCopy[lang].whatHappens.steps).toHaveLength(3);
    }
  });

  it('uses no em or en dashes', () => {
    expect(JSON.stringify(auditCopy)).not.toMatch(/[–—]/);
  });
});
