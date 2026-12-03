'use client';

import { Vault } from '@lucasmarkes/hairline/react';

/**
 * The security section's one object: a Hairline vault door whose dial turns as the pointer circles
 * it. It is named by the heading it illustrates (`labelledBy`), themed to the brand through the
 * --hairline-* variables in site.css (.vault), and it rests under reduced motion (the library's
 * own guard). On the server only its empty, sized box renders, so nothing shifts when it mounts.
 */
export function VaultFigure({ labelledBy }: { labelledBy: string }) {
  return <Vault className="vault" theme="dark" intensity={0.5} aria-labelledby={labelledBy} />;
}
