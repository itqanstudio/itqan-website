import { describe, expect, it } from 'vitest';
import nextConfig from '../../next.config.mjs';

interface Redirect {
  source: string;
  destination: string;
  permanent: boolean;
  has?: unknown;
}

async function redirects(): Promise<Redirect[]> {
  return (await nextConfig.redirects?.()) as Redirect[];
}

/** The redirect for a plain (parameter-free) source path. */
async function plain(source: string): Promise<Redirect | undefined> {
  return (await redirects()).find((r) => r.source === source);
}

/** The pattern inside `:slug( ... )` of the case-page rule for a language prefix. */
async function slugPattern(prefix: '' | '/ar'): Promise<RegExp> {
  const rule = (await redirects()).find((r) => r.source.startsWith(`${prefix}/work/:slug(`));
  expect(rule, `case rule for "${prefix}"`).toBeDefined();
  const inner = rule!.source.slice(`${prefix}/work/:slug(`.length, -1);
  return new RegExp(`^${inner}$`);
}

describe('legacy page redirects', () => {
  it.each([
    ['/about', '/#company'],
    ['/services', '/#build'],
    ['/contact', '/book'],
    ['/work', '/#work'],
    ['/ar/about', '/ar#company'],
    ['/ar/services', '/ar#build'],
    ['/ar/contact', '/ar/book'],
    ['/ar/work', '/ar#work'],
  ])('sends %s to %s', async (source, destination) => {
    const rule = await plain(source);
    expect(rule?.destination).toBe(destination);
    expect(rule?.permanent).toBe(true);
  });

  it.each([
    ['', '/#work'],
    ['/ar', '/ar#work'],
  ] as const)('sends retired case pages under "%s" to the work section', async (prefix, destination) => {
    const rule = (await redirects()).find((r) => r.source.startsWith(`${prefix}/work/:slug(`));
    expect(rule?.destination).toBe(destination);
    const pattern = await slugPattern(prefix);
    expect(pattern.test('medacs')).toBe(true);
    expect(pattern.test('lemon-garden')).toBe(true);
  });

  it.each(['', '/ar'] as const)('leaves the two live case pages alone under "%s"', async (prefix) => {
    const pattern = await slugPattern(prefix);
    expect(pattern.test('millow')).toBe(false);
    expect(pattern.test('nexilink')).toBe(false);
  });

  it('does not exclude a slug that only starts with a live one', async () => {
    const pattern = await slugPattern('/ar');
    expect(pattern.test('millow-two')).toBe(true);
  });
});
