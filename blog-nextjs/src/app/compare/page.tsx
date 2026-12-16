import type { Metadata } from 'next';
import Link from 'next/link';

import Footer from '@/components/v2/Footer';
import NavBar from '@/components/v2/NavBar';
import { comparePath, getComparePages } from '@/components/v2/compare/content';
import { compareUrl } from '@/components/v2/compare/seo';
import { SITE_URL } from '@/components/v2/thumbnail-pages/lib/config.mjs';
import { InlineText } from '@/components/v2/thumbnail-pages/Markdown';
import { jsonLdString } from '@/components/v2/thumbnail-pages/seo';
import s from '@/components/v2/thumbnail-pages/thumbnails.module.css';
import ThumbnailIdeasStrip from '@/components/v2/thumbnail-pages/ThumbnailIdeasStrip';

const PAGE_URL = `${SITE_URL}/compare`;
const TITLE = 'Compare YouTube Thumbnail Makers & Alternatives';
const DESCRIPTION =
  'Compare Base.Tube vs Canva, Photoshop, Pikzels, ThumbnailCreator and ThumbMagic — workflow, face tools, Test & Compare variants, audits and pricing.';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  keywords: [
    'ai thumbnail maker comparison',
    'youtube thumbnail maker alternatives',
    'pikzels alternative',
    'thumbnailcreator alternative',
    'thumbmagic alternative',
    'canva vs ai thumbnail maker',
    'photoshop vs ai thumbnail maker',
  ],
  alternates: { canonical: PAGE_URL },
  openGraph: {
    type: 'website',
    url: PAGE_URL,
    siteName: 'Base.Tube',
    title: `${TITLE} | Base.Tube`,
    description: DESCRIPTION,
    images: [{ url: `${SITE_URL}/images/og-card.webp`, width: 1200, height: 630, alt: 'Compare YouTube Thumbnail Makers — Base.Tube' }],
  },
  twitter: {
    card: 'summary_large_image',
    site: '@base_tube',
    title: `${TITLE} | Base.Tube`,
    description: DESCRIPTION,
    images: [`${SITE_URL}/images/og-card.webp`],
  },
};

export default function CompareHubRoute() {
  const pages = getComparePages().filter((p) => p.status === 'published');

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${PAGE_URL}#page`,
        url: PAGE_URL,
        name: TITLE,
        description: DESCRIPTION,
        inLanguage: 'en',
        isPartOf: { '@type': 'WebSite', name: 'Base.Tube', url: SITE_URL },
        breadcrumb: { '@id': `${PAGE_URL}#breadcrumb` },
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: pages.length,
          itemListElement: pages.map((p, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            name: p.title,
            url: compareUrl(p.slug),
          })),
        },
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${PAGE_URL}#breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
          { '@type': 'ListItem', position: 2, name: 'Compare', item: PAGE_URL },
        ],
      },
    ],
  };

  return (
    <div className="v2-root">
      <div className="v2-grain" aria-hidden />
      <NavBar />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(jsonLd) }} />

      <main style={{ paddingTop: 56 }}>
        <section className={`v2-tool-hero ${s.hero}`}>
          <div className="v2-container">
            <nav aria-label="Breadcrumb" className={s.crumbs}>
              <ol>
                <li>
                  <Link href="/">Home</Link>
                </li>
                <li aria-current="page">Compare</li>
              </ol>
            </nav>
            <span className={`v2-feature-tag orange ${s.heroTag}`}>Side-by-side comparisons</span>
            <h1 className={`v2-cp-h1 ${s.hubH1}`}>
              YouTube thumbnail makers,
              <br />
              <em>compared honestly.</em>
            </h1>
            <p className={`v2-cp-sub ${s.heroSub}`}>
              Point-by-point breakdowns of how Base.Tube compares to design editors and other AI thumbnail generators —
              where each tool wins, where it falls short, and who should pick which.
            </p>
            <div className={s.heroActions}>
              <Link className="v2-btn v2-btn-primary v2-btn-primary--lg" href="/ai-thumbnails">
                See AI Thumbnails <span aria-hidden>→</span>
              </Link>
              <Link className="v2-btn v2-btn-ghost" href="/pricing">
                Compare pricing
              </Link>
            </div>
          </div>
        </section>

        <div className="v2-sep" aria-hidden />

        <section className="v2-cp-section" aria-labelledby="compare-list-h">
          <div className="v2-container">
            <span className="v2-label">All comparisons</span>
            <h2 id="compare-list-h" className="v2-cp-section-h2">
              Base.Tube vs popular thumbnail tools
            </h2>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
                gap: 20,
                marginTop: 32,
              }}
            >
              {pages.map((p) => (
                <article
                  key={p.slug}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 14,
                    padding: 28,
                    borderRadius: 16,
                    border: '1px solid var(--v2-frost)',
                    background: 'rgba(255, 255, 255, 0.02)',
                  }}
                >
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 600,
                      letterSpacing: '1.4px',
                      textTransform: 'uppercase',
                      color: 'var(--v2-orange)',
                    }}
                  >
                    {p.themType}
                  </span>
                  <h3
                    style={{
                      margin: 0,
                      fontFamily: 'var(--font-dm-serif), Georgia, serif',
                      fontSize: 24,
                      fontWeight: 400,
                      lineHeight: 1.2,
                      color: 'var(--v2-text)',
                    }}
                  >
                    <Link href={comparePath(p.slug)} style={{ color: 'inherit', textDecoration: 'none' }}>
                      {p.them} vs {p.us}
                    </Link>
                  </h3>
                  <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.6, color: 'var(--v2-muted)', flex: 1 }}>
                    <InlineText text={p.description} />
                  </p>
                  <Link
                    href={comparePath(p.slug)}
                    style={{
                      fontSize: 14,
                      fontWeight: 600,
                      color: 'var(--v2-orange)',
                      textDecoration: 'none',
                      marginTop: 6,
                    }}
                  >
                    Read the full comparison →
                  </Link>
                </article>
              ))}
            </div>
          </div>
        </section>

        <div className="v2-sep" aria-hidden />

        <section className={s.ctaBand} aria-labelledby="compare-cta-h">
          <div className="v2-container">
            <div className={s.ctaInner}>
              <span className="v2-label">Test on your own channel</span>
              <h2 id="compare-cta-h" className={s.ctaH2}>
                Not sure which tool fits?
                <br />
                <em>Start with a free audit.</em>
              </h2>
              <p className={s.ctaText}>
                Run a free channel audit on your recent thumbnails and titles first, then generate three ideas in your
                channel&apos;s style with your welcome credits. No card needed.
              </p>
              <div className={s.ctaActions}>
                <Link className="v2-btn v2-btn-primary v2-btn-primary--lg" href="/youtube-channel-audit">
                  Free channel audit <span aria-hidden>→</span>
                </Link>
                <Link className="v2-btn v2-btn-ghost" href="/ai-thumbnails">
                  Explore AI Thumbnails
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <div className="v2-sep" aria-hidden />
      <ThumbnailIdeasStrip />
      <Footer />
    </div>
  );
}
