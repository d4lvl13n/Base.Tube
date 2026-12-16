'use client';

import Link from 'next/link';
import Image from 'next/image';
import { FREE_SIGNUP_URL } from '@/components/ai-thumbnails/catalog';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

/** The app's sign-in (beta.base.tube), for creators who already have an account. */
const SIGN_IN_URL = 'https://beta.base.tube/sign-in';

const LINKS: { href: string; label: string; external?: boolean }[] = [
  // Four links at most: the tools, the paid one, the next one, and what it costs. Thumbnail ideas, the
  // blog and the docs live in the footer.
  { href: '/tools', label: 'Tools' },
  { href: '/ai-thumbnails', label: 'AI Thumbnails' },
  { href: '/content-pass', label: 'Content Pass' },
  { href: '/pricing', label: 'Pricing' },
];

/**
 * The site's top bar: clear over the page, dark glass once it scrolls. On phones the links fold into
 * a menu button; the "Sign up free" button (the platform's sign-up, same tab) stays visible on every screen size.
 */
export default function NavBar() {
  const pathname = usePathname();
  const studioSignup = pathname === '/' || pathname === '/pricing' || /^\/(ai-thumbnails|thumbnails|compare)(\/|$)/.test(pathname);
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close the phone menu on navigation and with Escape.
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + '/');

  const links = LINKS.map(({ href, label, external }) => (
    <li key={href}>
      {external ? (
        <a href={href} target="_blank" rel="noopener noreferrer">
          {label}
        </a>
      ) : (
        <Link
          href={href}
          className={isActive(href) ? 'active' : ''}
          aria-current={isActive(href) ? 'page' : undefined}
          onClick={() => setOpen(false)}
        >
          {label}
        </Link>
      )}
    </li>
  ));

  return (
    <nav className={`v2-nav${scrolled || open ? ' v2-nav--scrolled' : ''}`} aria-label="Main">
      <div className="v2-nav-inner">
        <Link href="/" className="v2-nav-logo">
          <Image
            src="/images/basetube-logo.png"
            alt="Base.Tube"
            width={120}
            height={40}
            priority
            className="v2-nav-logo-img"
          />
        </Link>

        <ul className="v2-nav-links">{links}</ul>

        <div className="v2-nav-actions">
          <a href={SIGN_IN_URL} className="v2-nav-login">
            Log in
          </a>
          <a href={studioSignup ? FREE_SIGNUP_URL : 'https://beta.base.tube/sign-up'} className="v2-nav-cta">
            Sign up free
          </a>
          <button
            type="button"
            className="v2-nav-menu"
            aria-expanded={open}
            aria-controls="v2-nav-panel"
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen((value) => !value)}
          >
            <span aria-hidden="true" className={`v2-nav-menu-icon${open ? ' is-open' : ''}`} />
          </button>
        </div>
      </div>

      <ul id="v2-nav-panel" className={`v2-nav-panel${open ? ' is-open' : ''}`} hidden={!open}>
        {links}
        <li>
          <a href={SIGN_IN_URL}>Log in</a>
        </li>
      </ul>
    </nav>
  );
}
