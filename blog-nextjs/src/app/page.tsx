import type { Metadata } from 'next';
import HomePage from '@/components/home/HomePage';
import type { HomeOffer } from '@/components/home/content';
import { catalogTrial, entryPlan, formatPlanMoney, signUpUrl } from '@/components/ai-thumbnails/catalog';
import { getCatalog } from '@/components/ai-thumbnails/data';
import './home.css';

// Rebuilt at most once an hour with the live free trial and entry price from the app catalog.
export const revalidate = 3600;

const PAGE_URL = 'https://base.tube';
// The brand is already in the title: skip the layout's "%s | Base.Tube" template.
const TITLE = 'Base.Tube: Tools for YouTube Creators';
const DESCRIPTION =
  'Free YouTube tools, a free channel audit and AI thumbnails in your style to get more clicks today. Next: Content Pass, to sell your work straight to your fans.';
const OG_IMAGE = { url: '/images/og-home.jpg', width: 1200, height: 630, alt: 'Base.Tube: tools for YouTube creators', type: 'image/jpeg' };

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  keywords: 'youtube creator tools, free youtube tools, ai youtube thumbnails, youtube channel audit, Content Pass, own your audience, Base.Tube',
  alternates: {
    canonical: PAGE_URL,
    types: { 'application/rss+xml': `${PAGE_URL}/feed.xml` },
  },
  openGraph: {
    type: 'website',
    url: PAGE_URL,
    siteName: 'Base.Tube',
    locale: 'en_US',
    title: TITLE,
    description: DESCRIPTION,
    images: [OG_IMAGE],
  },
  twitter: {
    card: 'summary_large_image',
    site: '@base_tube',
    creator: '@base_tube',
    title: TITLE,
    description: DESCRIPTION,
    images: [{ url: OG_IMAGE.url, alt: OG_IMAGE.alt }],
  },
};

// Organization and WebSite structured data come from the root layout (one of each on every page).
export default async function Home() {
  const catalog = await getCatalog();
  const trial = catalogTrial(catalog);
  const plan = entryPlan(catalog);
  const offer: HomeOffer = {
    trialDays: trial?.days ?? null,
    fromPrice: plan ? formatPlanMoney(plan.prices.month.amountCents, plan.prices.month.currency) : null,
    trialUrl: trial && plan ? signUpUrl(plan.id, 'month', true) : null,
  };
  return <HomePage offer={offer} />;
}
