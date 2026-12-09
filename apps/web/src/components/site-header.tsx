'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const NAV = [
  { href: '/', label: 'Map Explorer' },
  { href: '/algorithm', label: 'Algorithm' },
  { href: '/codec', label: 'Encoder & Decoder' },
  { href: '/precision', label: 'Precision' },
  { href: '/compare', label: 'Libraries' },
  { href: '/settings', label: 'Settings' },
];

export function SiteHeader() {
  const path = usePathname();
  return (
    <header className="flex flex-wrap items-center gap-x-7 gap-y-2 border-b border-hairline bg-surface px-6 py-3">
      <Link href="/" className="font-heading text-lg font-bold tracking-tight text-ink no-underline">
        SVA Research
      </Link>
      <nav aria-label="Main" className="flex flex-wrap gap-1 text-sm font-semibold">
        {NAV.map((n) => {
          const active = n.href === '/' ? path === '/' : path.startsWith(n.href);
          return (
            <Link
              key={n.href}
              href={n.href}
              aria-current={active ? 'page' : undefined}
              className={`rounded px-3 py-2.5 no-underline ${active ? 'bg-tint text-ink' : 'text-ink-muted hover:text-ink'}`}
            >
              {n.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
