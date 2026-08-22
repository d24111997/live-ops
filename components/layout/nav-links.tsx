'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { Role } from '@/features/auth/types';
import { cn } from '@/lib/utils';

interface NavLink {
  href: string;
  label: string;
}

const NAV_LINKS: Record<Role, NavLink[]> = {
  admin: [{ href: '/admin', label: 'Tài khoản' }],
  manager: [
    { href: '/dashboard', label: 'Tổng quan' },
    { href: '/sessions', label: 'Phiên live' },
    { href: '/rooms', label: 'Phòng live' },
  ],
  staff: [{ href: '/sessions', label: 'Phiên live' }],
};

export function NavLinks({ role }: { role: Role }) {
  const pathname = usePathname();

  return (
    <nav className="flex items-center gap-1">
      {NAV_LINKS[role].map((link) => {
        const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
        return (
          <Link
            key={link.href}
            href={link.href}
            className={cn(
              'px-3 py-1.5 font-mono text-sm no-underline',
              active ? 'bg-ink text-paper' : 'text-ink hover:bg-ash',
            )}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
