'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { MapPin } from 'lucide-react';
import { useAuthPrompt } from './auth-prompt';
import { authClient } from '@/lib/auth-client';

export function Footer() {
  const pathname = usePathname();
  return pathname === '/dashboard' || pathname.startsWith('/dashboard/') ? null : <PublicFooter />;
}
function PublicFooter() {
  const { data, isPending, error } = authClient.useSession();
  const openAuth = useAuthPrompt();
  const accountLinks = data?.user
    ? [
        { href: '/dashboard', label: 'Dashboard' },
        { href: '/dashboard?view=profile', label: 'My profile' },
      ]
    : [
        { href: '/login', label: 'Sign in' },
        { href: '/register', label: 'Create account' },
      ];

  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-grid">
          <div className="footer-brand-block">
            <Link href="/" className="brand footer-brand" aria-label="nitya home">
              <Image src="/brand/icon.svg" width={36} height={36} alt="" />
              <span>nitya</span>
            </Link>
            <p className="footer-tagline">Everyday needs, simplified.</p>
            <p className="footer-description">
              Fresh groceries and everyday essentials, all in one place.
            </p>
          </div>
          <nav aria-label="Footer explore">
            <h2>Explore</h2>
            <ul>
              {[
                { href: '/', label: 'Home' },
                { href: '/shop', label: 'Shop' },
                { href: '/cart', label: 'Cart' },
              ].map(({ href, label }) => (
                <li key={href}>
                  <Link
                    href={href}
                    onClick={(event) => {
                      if (href !== '/cart') return;
                      if (isPending) event.preventDefault();
                      else if (!data?.user && !error) {
                        event.preventDefault();
                        openAuth('/cart');
                      }
                    }}
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <nav aria-label="Footer account" aria-busy={isPending}>
            <h2>Account</h2>
            <ul>
              {(isPending ? [] : accountLinks).map(({ href, label }) => (
                <li key={href}>
                  <Link href={href}>{label}</Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="footer-bottom">
          <p>© {new Date().getFullYear()} nitya. All rights reserved.</p>
          <Link href="/privacy-policy" className="underline underline-offset-4">
            Privacy Policy
          </Link>
          <p className="footer-location">
            <MapPin size={16} aria-hidden="true" /> Bangladesh
          </p>
        </div>
      </div>
    </footer>
  );
}
