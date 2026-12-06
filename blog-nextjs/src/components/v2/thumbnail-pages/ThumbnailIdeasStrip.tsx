import Image from 'next/image';
import Link from 'next/link';

import { HUB_MIN_LIVE_PAGES } from './lib/config.mjs';
import type { PagesIndexEntry } from './lib/content.mjs';
import pagesIndexJson from './lib/pages-index.json';
import st from './strip.module.css';

const ALL = (pagesIndexJson as { pages: PagesIndexEntry[] }).pages;

/**
 * The thumbnail-idea pages to link from the rest of the site. Once enough pages are live, only
 * live ones (indexed pages never point to drafts); before that, every page that has images.
 */
export function linkablePages(): PagesIndexEntry[] {
  const live = ALL.filter((p) => p.live);
  return live.length >= HUB_MIN_LIVE_PAGES ? live : ALL;
}

const FEATURED_COVERS = ['fortnite', 'minecraft', 'roblox', 'gta-6'];

const CURATED_MAKERS = [
  { href: '/fortnite-thumbnail-maker', label: 'Fortnite thumbnail maker' },
  { href: '/minecraft-thumbnail-maker', label: 'Minecraft thumbnail maker' },
  { href: '/roblox-thumbnail-maker', label: 'Roblox thumbnail maker' },
  { href: '/gta-6-thumbnail-maker', label: 'GTA 6 thumbnail maker' },
  { href: '/call-of-duty-thumbnail-maker', label: 'Call of Duty thumbnail maker' },
  { href: '/zelda-ocarina-of-time-thumbnail-maker', label: 'Zelda thumbnail maker' },
  { href: '/clash-royale-thumbnail-maker', label: 'Clash Royale thumbnail maker' },
  { href: '/geometry-dash-thumbnail-maker', label: 'Geometry Dash thumbnail maker' },
];

const CURATED_STYLES = ['he-ate-them', 'nba', 'chess', 'cursed', 'mrbeast', 'clickbait', 'funny', 'meme'];

const CURATED_TOOLS = [
  { href: '/youtube-channel-audit', label: 'Free channel audit' },
  { href: '/pricing', label: 'Base.Tube pricing' },
  { href: '/compare', label: 'Compare AI thumbnail makers' },
  { href: '/compare/pikzels-alternative', label: 'Pikzels vs Base.Tube' },
  { href: '/compare/canva-youtube-thumbnail', label: 'Canva vs AI thumbnails' },
  { href: '/youtube-thumbnail-size', label: 'Thumbnail size guide' },
  { href: '/tools/youtube-thumbnail-preview', label: 'Thumbnail preview' },
  { href: '/creators/youtube', label: 'YouTube creators' },
];

/**
 * Curated internal-linking strip shown above the footer of tools, blog and product pages:
 * 4 featured game covers + compact rows for top BoFU thumbnail makers, top styles/genres, and tools.
 * Keeps link count focused (~24 links instead of 55+) so PageRank flows to priority pages.
 */
export default function ThumbnailIdeasStrip({ containerClassName = 'v2-container' }: { containerClassName?: string } = {}) {
  const pages = linkablePages();
  if (pages.length === 0) return null;
  const bySlug = new Map(pages.map((p) => [p.slug, p]));
  const covers = FEATURED_COVERS.map((slug) => bySlug.get(slug)).filter((p): p is PagesIndexEntry => Boolean(p));
  const styles = CURATED_STYLES.map((slug) => bySlug.get(slug)).filter((p): p is PagesIndexEntry => Boolean(p));

  const groups: Array<{ id: string; label: string; links: Array<{ href: string; label: string }> }> = [
    { id: 'makers', label: 'Thumbnail makers', links: CURATED_MAKERS },
    ...(styles.length > 0
      ? [
          {
            id: 'styles',
            label: 'Popular styles & genres',
            links: styles.map((p) => ({ href: `/thumbnails/${p.slug}`, label: `${p.name} thumbnails` })),
          },
        ]
      : []),
    { id: 'tools', label: 'Tools & comparisons', links: CURATED_TOOLS },
  ];

  return (
    <section className={st.strip} aria-labelledby="thumbnail-ideas-strip-h">
      <div className={containerClassName}>
        <div className={st.head}>
          <div>
            <span className={st.eyebrow}>Thumbnail ideas &amp; makers</span>
            <h2 id="thumbnail-ideas-strip-h" className={st.title}>
              Ideas and AI makers for your next thumbnail
            </h2>
          </div>
          <div className={st.allLinks}>
            <Link href="/thumbnails/gaming">
              All gaming thumbnails <span aria-hidden>→</span>
            </Link>
            <Link href="/thumbnails">
              All {pages.length} thumbnail guides <span aria-hidden>→</span>
            </Link>
          </div>
        </div>

        {covers.length > 0 && (
          <ul className={st.covers}>
            {covers.map((p) => (
              <li key={p.slug}>
                <Link href={`/thumbnails/${p.slug}`} className={st.cover}>
                  <span className={st.coverMedia}>
                    <Image src={p.cover.src} alt={p.cover.alt} fill sizes="(max-width: 640px) 50vw, 280px" className={st.coverImg} />
                  </span>
                  <span className={st.coverName}>{p.name} thumbnails</span>
                </Link>
              </li>
            ))}
          </ul>
        )}

        <div className={st.groups}>
          {groups.map((group) => (
            <div key={group.id} className={st.group}>
              <h3 id={`thumbnail-ideas-${group.id}`} className={st.groupLabel}>
                {group.label}
              </h3>
              <ul className={st.chips} aria-labelledby={`thumbnail-ideas-${group.id}`}>
                {group.links.map((item) => (
                  <li key={item.href}>
                    <Link href={item.href} className={st.chip}>
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
