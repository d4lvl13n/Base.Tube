import { Metadata } from 'next';
import ContentPassPage, { CONTENT_PASS_FAQS } from '@/components/v2/ContentPassPage';

const PAGE_URL = 'https://base.tube/content-pass';
const TITLE = 'Content Pass — The Patreon Alternative You Own';
const DESCRIPTION =
  'A one-time pass that unlocks a creator\'s content for life: the Patreon alternative where creators keep 90% and fans own their access. No subscriptions.';

export const metadata: Metadata = {
  // No brand in the page title: the layout template appends " | Base.Tube".
  title: TITLE,
  description: DESCRIPTION,
  keywords:
    'content pass, patreon alternative, one-time creator pass, youtuber audience pass, creator monetization platform, 90% revenue share, fan ownership',
  authors: [{ name: 'Base.Tube' }],
  openGraph: {
    type: 'website',
    url: PAGE_URL,
    title: `${TITLE} | Base.Tube`,
    description:
      'A one-time pass that unlocks a creator\'s content for life — the Patreon alternative where creators keep 90% and fans own their access. Buy once, transfer anytime, no subscriptions.',
    images: [
      {
        url: 'https://base.tube/images/og-card.webp',
        width: 1200,
        height: 630,
        alt: 'Base.Tube Content Pass',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    site: '@base_tube',
    title: `${TITLE} | Base.Tube`,
    description:
      'A one-time pass that unlocks a creator\'s content for life — the Patreon alternative where creators keep 90% and fans own their access. Buy once, transfer anytime, no subscriptions.',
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
      '@type': 'WebPage',
      '@id': `${PAGE_URL}#webpage`,
      url: PAGE_URL,
      name: TITLE,
      description: DESCRIPTION,
      inLanguage: 'en',
      isPartOf: { '@type': 'WebSite', name: 'Base.Tube', url: 'https://base.tube' },
      breadcrumb: { '@id': `${PAGE_URL}#breadcrumb` },
    },
    {
      '@type': 'BreadcrumbList',
      '@id': `${PAGE_URL}#breadcrumb`,
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Base.Tube', item: 'https://base.tube' },
        { '@type': 'ListItem', position: 2, name: 'Content Pass', item: PAGE_URL },
      ],
    },
    {
      '@type': 'FAQPage',
      '@id': `${PAGE_URL}#faq`,
      mainEntity: CONTENT_PASS_FAQS.map((item) => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: { '@type': 'Answer', text: item.a },
      })),
    },
  ],
};

export default function ContentPassRoute() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />
      <ContentPassPage />
    </>
  );
}
