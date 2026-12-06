import { Metadata } from 'next';
import ToolsPage from '@/components/v2/ToolsPage';
import { TOOLS } from '@/components/v2/tools-directory/ToolsDirectory';

const PAGE_URL = 'https://base.tube/tools';
const TITLE = 'Free Creator Tools: Channel Audit & Thumbnails';
const DESCRIPTION =
  'Free tools for YouTube creators: audit your thumbnails and titles, then make new thumbnails in your channel\'s style. Measure results with your real CTR.';

// Titles must NOT contain the brand: the root layout template appends " | Base.Tube".
// Open Graph / Twitter titles are not templated, so they carry the brand once.
export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  keywords:
    'free creator tools, youtube thumbnail tools, youtube channel audit, ai thumbnail generator, youtube thumbnail audit, creator tools free',
  authors: [{ name: 'Base.Tube' }],
  openGraph: {
    type: 'website',
    url: PAGE_URL,
    title: `${TITLE} | Base.Tube`,
    description:
      'Audit your thumbnails and titles for free, and make new thumbnails in your channel\'s style. Connect YouTube to see your real click-through rate.',
    images: [
      {
        url: 'https://base.tube/images/og-card.webp',
        width: 1200,
        height: 630,
        alt: 'Base.Tube Creator Tools',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    site: '@base_tube',
    title: `${TITLE} | Base.Tube`,
    description: 'Free channel audit and AI thumbnails in your own style. Measure with your real CTR.',
    images: ['https://base.tube/images/og-card.webp'],
  },
  alternates: {
    canonical: PAGE_URL,
  },
};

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
      isPartOf: { '@type': 'WebSite', name: 'Base.Tube', url: 'https://base.tube' },
      breadcrumb: { '@id': `${PAGE_URL}#breadcrumb` },
      mainEntity: {
        '@type': 'ItemList',
        name: 'Free YouTube Creator Tools by Base.Tube',
        numberOfItems: TOOLS.length,
        itemListElement: TOOLS.map((tool, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: tool.name,
          description: tool.desc,
          url: `https://base.tube${tool.href}`,
        })),
      },
    },
    {
      '@type': 'BreadcrumbList',
      '@id': `${PAGE_URL}#breadcrumb`,
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Base.Tube', item: 'https://base.tube' },
        { '@type': 'ListItem', position: 2, name: 'Free Tools', item: PAGE_URL },
      ],
    },
  ],
};

export default function ToolsRoute() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />
      <ToolsPage />
    </>
  );
}
