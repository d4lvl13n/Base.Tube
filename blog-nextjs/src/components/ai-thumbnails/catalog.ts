// Public offer and plan data from GET /subscriptions/plans. Marketing pages use
// the same credit amounts, expiration and prices as the signed-in Studio.

export type BillingInterval = 'month' | 'year';

/** The default billing period for paid plans. */
export const DEFAULT_INTERVAL: BillingInterval = 'month';

export interface PlanMonthPrice {
  amountCents: number;
  currency: string;
}

export interface PlanYearPrice extends PlanMonthPrice {
  /** The yearly price spread over 12 months. */
  monthlyEquivalentCents: number;
  /** The saving against 12 monthly payments, in whole percent (computed by the server). */
  savingsPercent: number;
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  /** Upgrade order: a higher rank is a bigger plan. */
  rank: number;
  videosPerMonth: number;
  creditsPerMonth: number;
  channelProfiles: number;
  /** Ready-to-show English lines: only what the product really does. */
  highlights: string[];
  prices: { month: PlanMonthPrice; year: PlanYearPrice };
}

export interface WelcomeOffer {
  days: number;
  videos: number;
  credits: number;
}

export interface SubscriptionCatalog {
  /** Credits one video costs (3 concepts, 2 edits, 1 audit, rounded). */
  videoCredits: number;
  videoBreakdown: {
    concepts: number;
    conceptCredits: number;
    edits: number;
    editCredits: number;
    audits: number;
    auditCredits: number;
  };
  rolloverMonths: number;
  free: { channelProfiles: number };
  welcome?: WelcomeOffer | null;
  plans: SubscriptionPlan[];
}

// ---------------------------------------------------------------------------------------------
// Links to the app (the contract with beta.base.tube, spec section 6)
// ---------------------------------------------------------------------------------------------

export const APP_ORIGIN = 'https://beta.base.tube';
export const AUDIT_URL = `${APP_ORIGIN}/ai-thumbnails/audit`;
export const SIGN_IN_URL = `${APP_ORIGIN}/ai-thumbnails/sign-in`;
export const PRICING_URL = `${APP_ORIGIN}/ai-thumbnails/pricing`;
export const STUDIO_URL = `${APP_ORIGIN}/ai-thumbnails/projects`;
export const REFUND_URL = `${APP_ORIGIN}/refund`;
export const PRIVACY_URL = `${APP_ORIGIN}/privacy`;
export const TERMS_URL = `${APP_ORIGIN}/terms`;
export const CREATOR_HUB_URL = `${APP_ORIGIN}/creator-hub`;

// Clear any stale checkout intent when starting free, including after a prior visit to pricing.
export const FREE_SIGNUP_URL = `${APP_ORIGIN}/ai-thumbnails/sign-up?start=free`;

/** Only an explicit paid plan selection should carry billing parameters. */
export function signUpUrl(planId: string, interval: BillingInterval): string {
  const query = new URLSearchParams({ plan: planId, interval });
  return `${APP_ORIGIN}/ai-thumbnails/sign-up?${query.toString()}`;
}

/** The smallest plan (lowest rank) for the starting price. */
export function entryPlan(catalog: SubscriptionCatalog | null | undefined): SubscriptionPlan | null {
  if (!catalog?.plans.length) return null;
  return catalog.plans.reduce((smallest, plan) => (plan.rank < smallest.rank ? plan : smallest));
}

// The page is English only: numbers and prices are written the US way on the server and in every
// browser, so the server's HTML and the browser's first render always agree.
const LOCALE = 'en-US';

/** "$24" for a whole amount, "$16.58" otherwise; the amount and currency come from the catalog only. */
export function formatPlanMoney(priceCents: number, currency: string): string {
  const code = (currency || 'usd').toUpperCase();
  const whole = priceCents % 100 === 0;
  try {
    return new Intl.NumberFormat(LOCALE, {
      style: 'currency',
      currency: code,
      minimumFractionDigits: whole ? 0 : 2,
      maximumFractionDigits: whole ? 0 : 2,
    }).format(priceCents / 100);
  } catch {
    // The currency code is not one Intl knows.
    return `${(priceCents / 100).toFixed(2)} ${code}`;
  }
}

export const formatCount = (value: number) => value.toLocaleString(LOCALE);

/** "$24/month", "$199/year". */
export function planPriceText(plan: SubscriptionPlan, interval: BillingInterval): string {
  const price = plan.prices[interval];
  return `${formatPlanMoney(price.amountCents, price.currency)}/${interval}`;
}

/** "Start Creator · $24/month". */
export const startPlanLabel = (plan: SubscriptionPlan, interval: BillingInterval) => `Start ${plan.name} · ${planPriceText(plan, interval)}`;

/** The best yearly saving in the catalog, as the server computed it. */
export const bestYearlySaving = (plans: SubscriptionPlan[]) => plans.reduce((best, plan) => Math.max(best, plan.prices.year.savingsPercent || 0), 0);

// ---------------------------------------------------------------------------------------------
// The start offer for a visitor (the app's StartOffer, visitor branches only)
// ---------------------------------------------------------------------------------------------

export type StartOffer = WelcomeOffer | null;

/** Never advertise a trial or paid checkout as the free welcome offer. */
export function startOffer(catalog: SubscriptionCatalog | null): StartOffer {
  const gift = catalog?.welcome;
  if (!gift || ![gift.days, gift.videos, gift.credits].every((n) => Number.isSafeInteger(n) && n > 0)) return null;
  return gift;
}

export function startOfferTerms(offer: StartOffer): string | null {
  if (!offer) return null;
  return `Get ${formatCount(offer.credits)} free credits for about ${offer.videos} video${offer.videos === 1 ? '' : 's'}. Use them within ${offer.days} days. No card. No watermark. No auto-renewal.`;
}

export function welcomeSchemaOffers(catalog: SubscriptionCatalog | null) {
  const gift = startOffer(catalog);
  if (!gift) return [];
  return [
    {
      '@type': 'Offer',
      name: 'AI Thumbnails welcome credits',
      price: '0',
      priceCurrency: 'USD',
      url: FREE_SIGNUP_URL,
      description: `One-time offer for new accounts with a verified email. ${startOfferTerms(gift)}`,
    },
  ];
}

export interface FaqItem {
  question: string;
  answer: string;
}

export function landingFaq(catalog: SubscriptionCatalog | null): FaqItem[] {
  const gift = startOffer(catalog);
  const planCredits =
    catalog?.rolloverMonths === 0
      ? 'Plan credits stay usable until the end of the month they are for.'
      : 'Plan credits stay usable until the end of the following month.';
  const items: Array<FaqItem | null> = [
    {
      question: 'Will this increase my views?',
      answer:
        'We can’t promise that, and anyone who does is guessing. Better thumbnails give your video a better chance. Connect YouTube to see each video’s real click rate.',
    },
    {
      question: 'Will it look AI-made?',
      answer: 'It starts from your video and your real face, in your channel’s style. You pick, and change anything in plain words.',
    },
    {
      question: 'Can I use my face?',
      answer: 'Yes. Add a photo to your channel profile once; it’s used in every idea you ask for.',
    },
    {
      question: 'How many thumbnails can I generate?',
      answer: catalog ? `Each new Studio thumbnail uses ${catalog.videoBreakdown.conceptCredits} credits. The maximum shown on each plan assumes all monthly credits go to new thumbnails. AI edits, thumbnail reviews and channel audits use the same balance, leaving fewer credits for generation.` : 'Monthly credits are shared across new thumbnails, AI edits and audits. See the pricing page for current allowances.',
    },
    gift
      ? {
          question: 'How do I get free credits?',
          answer: `Verify your email on a new account to get ${formatCount(gift.credits)} credits once. That covers about ${gift.videos} videos with three concepts, two edits and a review per video. You have ${gift.days} days to use them. No card is required and you’re only charged if you choose to buy a plan or credit pack.`,
        }
      : null,
    {
      question: 'Do credits expire?',
      answer: `${planCredits}${gift ? ` Welcome credits expire after ${gift.days} days.` : ''} Credit packs never expire.`,
    },
    {
      question: 'Why not Canva or Photoshop?',
      answer: 'They’re great if you have the time and the eye. AI Thumbnails gives you three finished ideas per video, in your style.',
    },
    {
      question: 'Can I cancel anytime?',
      answer: 'Yes, from Settings › Subscription. Your credits stay usable until they expire.',
    },
  ];
  return items.filter((item): item is FaqItem => item !== null);
}
