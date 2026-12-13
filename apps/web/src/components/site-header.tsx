'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Button } from '@/components/ui/button';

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
    <header className="flex flex-wrap items-center gap-x-7 gap-y-2 border-b bg-background px-6 py-3">
      <Link href="/" className="font-heading text-lg font-bold tracking-tight">
        SVA Research
      </Link>
      <nav aria-label="Main" className="flex flex-wrap gap-1">
        {NAV.map((n) => {
          const active = n.href === '/' ? path === '/' : path.startsWith(n.href);
          return (
            <Button
              key={n.href}
              variant={active ? 'secondary' : 'ghost'}
              nativeButton={false}
              render={<Link href={n.href} aria-current={active ? 'page' : undefined} />}
            >
              {n.label}
            </Button>
          );
        })}
      </nav>
    </header>
  );
}
