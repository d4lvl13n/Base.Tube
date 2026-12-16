import type { Metadata } from 'next';
import Link from 'next/link';

import NavBar from '@/components/v2/NavBar';
import Footer from '@/components/v2/Footer';
import PlanChoices from '@/components/ai-thumbnails/PlanChoices';
import {
  startOffer,
  welcomeSchemaOffers,
  formatPlanMoney,
  landingFaq,
  PRICING_URL,
  type SubscriptionCatalog,
} from '@/components/ai-thumbnails/catalog';
import { getCatalog } from '@/components/ai-thumbnails/data';
import { creditUsageText } from '@/components/ai-thumbnails/pricingCopy';
import '../ai-thumbnails/ai-thumbnails.css';
import p from './pricing.module.css';

// Rebuilt at most once an hour with live plans, prices and welcome terms from the app catalog.
export const revalidate = 3600;

const PAGE_URL = 'https://base.tube/pricing';
const TITLE = 'Base.Tube Pricing: AI Thumbnails, Tools & Content Pass';
const DESCRIPTION =
  'Compare Base.Tube AI thumbnail plans, monthly and yearly prices, credit packs and free creator tools. See what each video costs before you subscribe.';

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  keywords: [
    'base.tube pricing',
    'ai thumbnail maker pricing',
    'youtube thumbnail generator pricing',
    'content pass fees',
    'free youtube channel audit',
  ],
  alternates: { canonical: PAGE_URL },
  openGraph: {
    type: 'website',
    url: PAGE_URL,
    siteName: 'Base.Tube',
    locale: 'en_US',
    title: TITLE,
    description: DESCRIPTION,
    images: [{ url: 'https://base.tube/images/og-card.webp', width: 1200, height: 630, alt: 'Base.Tube Pricing' }],
  },
  twitter: {
    card: 'summary_large_image',
    site: '@base_tube',
    title: TITLE,
    description: DESCRIPTION,
    images: ['https://base.tube/images/og-card.webp'],
  },
};

function pricingFaqs(catalog: SubscriptionCatalog | null) {
  const base = landingFaq(catalog).filter((item) =>
    /credits|generate|cancel/i.test(item.question),
  );
  return [
    ...base,
    {
      question: 'Are the YouTube browser tools and channel audit really free?',
      answer:
        'Yes. All browser tools (thumbnail size checker, resizer, preview, tester, title checker, fonts, backgrounds, downloader, banner checker) are $0 with no account required. The YouTube channel audit is also free during the beta.',
    },
    {
      question: 'How much does Content Pass cost for creators?',
      answer:
        'There is $0 upfront cost and no monthly SaaS fee for Content Pass. Creators keep 90% of every primary pass sale (Base.Tube takes a 10% platform fee) plus an automatic 5% royalty on secondary transfers.',
    },
  ];
}

function buildJsonLd(catalog: SubscriptionCatalog | null, faqs: Array<{ question: string; answer: string }>) {
  const paidOffers = (catalog?.plans ?? [])
    .filter((plan) => plan.prices.month.currency.toLowerCase() === 'usd')
    .map((plan) => {
      const price = (plan.prices.month.amountCents / 100).toFixed(2);
      return {
        '@type': 'Offer',
        name: `AI Thumbnails — ${plan.name}`,
        price,
        priceCurrency: 'USD',
        url: PAGE_URL,
        priceSpecification: {
          '@type': 'UnitPriceSpecification',
          price,
          priceCurrency: 'USD',
          unitCode: 'MON',
          referenceQuantity: { '@type': 'QuantitativeValue', value: 1, unitCode: 'MON' },
        },
      };
    });

  const offers = [...welcomeSchemaOffers(catalog), ...paidOffers];
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'SoftwareApplication',
        '@id': `${PAGE_URL}#app`,
        name: 'Base.Tube',
        applicationCategory: 'MultimediaApplication',
        operatingSystem: 'Web',
        url: PAGE_URL,
        description: DESCRIPTION,
        publisher: { '@type': 'Organization', name: 'Base.Tube', url: 'https://base.tube' },
        ...(offers.length ? { offers } : {}),
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${PAGE_URL}#breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://base.tube' },
          { '@type': 'ListItem', position: 2, name: 'Pricing', item: PAGE_URL },
        ],
      },
      {
        '@type': 'FAQPage',
        '@id': `${PAGE_URL}#faq`,
        mainEntity: faqs.map((item) => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: { '@type': 'Answer', text: item.answer },
        })),
      },
    ],
  };
}

export default async function PricingPage() {
  const catalog = await getCatalog();
  const gift = startOffer(catalog);
  const faqs = pricingFaqs(catalog);
  const jsonLd = buildJsonLd(catalog, faqs);

  return (
    <div className="v2-root">
      <div className="v2-grain" aria-hidden />
      <NavBar />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />

      <main style={{ paddingTop: 56 }}>
        {/* ── HERO ─────────────────────────────────────────────── */}
        <section className="v2-cp-hero">
          <div className="v2-container">
            <span className="v2-label">Pricing</span>
            <h1 className="v2-cp-h1">
              Simple pricing for creators.
              <br />
              <em>Start free, upgrade when it pays off.</em>
            </h1>
            <p className="v2-cp-sub" style={{ maxWidth: 640 }}>
              {gift && `Try AI Thumbnails with ${gift.credits} free credits when you verify your email. No card needed. `}
              For more credits, choose a one-time pack or a monthly or yearly plan. Our browser tools and channel audit are free.
            </p>
          </div>
        </section>

        <div className="v2-sep" aria-hidden />

        {/* ── AI THUMBNAILS PLANS ──────────────────────────────── */}
        <section className="v2-cp-section" id="ai-thumbnails" aria-labelledby="pricing-ai-h">
          <div className="v2-container">
            <span className="v2-label">AI Thumbnails</span>
            <h2 id="pricing-ai-h" className="v2-cp-section-h2">
              Three thumbnail concepts per video, in your channel&apos;s style.
            </h2>
            {catalog && (
              <p className="v2-cp-sub" style={{ maxWidth: 680, marginTop: 12 }}>
                {creditUsageText(catalog.videoBreakdown)}
              </p>
            )}

            <div className="lp" style={{ background: 'transparent', marginTop: 32 }}>
              {catalog ? (
                <PlanChoices catalog={catalog} />
              ) : (
                <p style={{ color: 'var(--v2-muted)' }}>
                  See current live plans and credit packs on{' '}
                  <a href={PRICING_URL} style={{ color: 'var(--v2-orange)' }}>
                    Base.Tube Studio pricing →
                  </a>
                </p>
              )}
            </div>

            <p style={{ marginTop: 24, fontSize: 14, color: 'var(--v2-muted)' }}>
              Need one-off credits without a subscription?{' '}
              <a href={PRICING_URL} style={{ color: 'var(--v2-orange)', textDecoration: 'underline' }}>
                See credit packs in the Studio →
              </a>
            </p>
          </div>
        </section>

        <div className="v2-sep" aria-hidden />

        {/* ── AT-A-GLANCE TABLE (GEO / AI EXTRACTABLE) ─────────── */}
        <section className="v2-cp-section" aria-labelledby="pricing-overview-h">
          <div className="v2-container">
            <span className="v2-label">At a glance</span>
            <h2 id="pricing-overview-h" className="v2-cp-section-h2">
              Every Base.Tube product, side by side
            </h2>

            <div className={p.tableCard}>
              <table className={p.table}>
                <thead>
                  <tr>
                    <th scope="col">Product</th>
                    <th scope="col">Price</th>
                    <th scope="col">What&apos;s included</th>
                    <th scope="col" className={p.actionCell}>Start</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th scope="row" className={p.productCell}>Free Creator Tools</th>
                    <td className={`${p.priceCell} ${p.priceFree}`}>$0 forever</td>
                    <td className={p.descCell}>
                      Size checker, resizer, feed preview, A/B tester, title checker, fonts, backgrounds, downloader &amp; banner checker
                    </td>
                    <td className={p.actionCell}>
                      <Link href="/tools" className={p.actionLink}>
                        Open tools <span aria-hidden>→</span>
                      </Link>
                    </td>
                  </tr>
                  <tr>
                    <th scope="row" className={p.productCell}>YouTube Channel Audit</th>
                    <td className={`${p.priceCell} ${p.priceFree}`}>$0 (beta)</td>
                    <td className={p.descCell}>
                      Written thumbnail &amp; title critique across recent videos, plus real YouTube CTR when connected
                    </td>
                    <td className={p.actionCell}>
                      <Link href="/youtube-channel-audit" className={p.actionLink}>
                        Run audit <span aria-hidden>→</span>
                      </Link>
                    </td>
                  </tr>
                  <tr className={p.rowHighlight}>
                    <th scope="row" className={p.productCell}>
                      AI Thumbnails
                      <span className={p.productBadge}>Popular</span>
                    </th>
                    <td className={`${p.priceCell} ${p.priceAccent}`}>
                      {catalog?.plans[0]
                        ? `From ${formatPlanMoney(catalog.plans[0].prices.month.amountCents, catalog.plans[0].prices.month.currency)}/mo`
                        : 'Monthly / yearly'}
                    </td>
                    <td className={p.descCell}>
                      3 concepts per video, face &amp; channel style memory, plain-English edits, Test &amp; Compare exports
                      {gift ? ` (${gift.credits} free credits at sign-up)` : ''}
                    </td>
                    <td className={p.actionCell}>
                      <Link href="/ai-thumbnails" className={p.actionLink}>
                        See features <span aria-hidden>→</span>
                      </Link>
                    </td>
                  </tr>
                  <tr>
                    <th scope="row" className={p.productCell}>Content Pass</th>
                    <td className={p.priceCell}>$0 upfront · 90% split</td>
                    <td className={p.descCell}>
                      One-time transferable fan access passes, 10% platform fee on primary sales &amp; 5% creator resale royalty
                    </td>
                    <td className={p.actionCell}>
                      <Link href="/content-pass" className={p.actionLink}>
                        How it works <span aria-hidden>→</span>
                      </Link>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <div className="v2-sep" aria-hidden />

        {/* ── FAQ ──────────────────────────────────────────────── */}
        <section className="v2-cp-section" aria-labelledby="pricing-faq-h">
          <div className="v2-container">
            <span className="v2-label">FAQ</span>
            <h2 id="pricing-faq-h" className="v2-cp-section-h2">
              Pricing questions, answered.
            </h2>
            <div className="v2-faq">
              {faqs.map((item) => (
                <details key={item.question} className="v2-faq-item">
                  <summary className="v2-faq-q">{item.question}</summary>
                  <p className="v2-faq-a">{item.answer}</p>
                </details>
              ))}
            </div>
            <p style={{ marginTop: 32, fontSize: 15, color: 'var(--v2-muted)' }}>
              Comparing tools before picking a plan?{' '}
              <Link href="/compare" style={{ color: 'var(--v2-orange)', fontWeight: 600 }}>
                See Base.Tube vs Canva, Photoshop, Pikzels &amp; more →
              </Link>
            </p>
          </div>
        </section>
      </main>

      <div className="v2-sep" aria-hidden />
      <Footer />
    </div>
  );
}
