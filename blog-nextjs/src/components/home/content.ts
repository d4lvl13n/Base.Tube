// The home page's fixed facts. Numbers and quotes come only from the owner's research in
// business-scout/basetube/research-tenant (stats.md for public statistics with their source, and
// pains.jsonl for creator quotes checked word for word against the Reddit thread). Each one is shown
// on the page with its source. Prices and the free trial are never written here: they come from the
// app's live plan catalog (see app/page.tsx). Content Pass terms match /pricing.
import { DEMO } from '@/components/ai-thumbnails/content';

export { DEMO };

/** The platform's sign-up page (the product app lives on beta.base.tube). */
export const SIGN_UP_URL = 'https://beta.base.tube/sign-up';

/** What the AI Thumbnails offer costs today, read from the app's catalog; null fields when it is unavailable. */
export interface HomeOffer {
  /** Free trial length in days, or null when trials are off or the catalog could not be read. */
  trialDays: number | null;
  /** The entry plan's monthly price, formatted ("$24"), or null. */
  fromPrice: string | null;
  /** The app's sign-up for the entry plan with the free trial (beta.base.tube), or null when trials are off. */
  trialUrl: string | null;
}

const CHANNELS = '/images/ai-thumbnails/channels';

/**
 * "Know your buyers": an example buyer list (invented names, labelled "Example" on the page) that
 * fills in sale after sale. Some rows have a face, the others their initial.
 */
export const BUYERS: { name: string; bought: string; face: string | null; tint: string }[] = [
  { name: 'Léa M.', bought: 'Full course', face: null, tint: '#f2b300' },
  { name: 'Kofi A.', bought: 'Director’s cut', face: `${CHANNELS}/ben.webp`, tint: '#3b9eff' },
  { name: 'Hana T.', bought: 'Archive pass', face: null, tint: '#fb7185' },
  { name: 'Mateo R.', bought: 'Film', face: `${CHANNELS}/tom.webp`, tint: '#11c48a' },
  { name: 'Aisha K.', bought: 'Workshop', face: `${CHANNELS}/ana.webp`, tint: '#c084fc' },
  { name: 'Sven L.', bought: 'Full course', face: null, tint: '#60a5fa' },
];

export interface Source {
  label: string;
  url: string;
}

/** Why Content Pass: the platform's cut, in one public number (stats.md, row 1). */
export const PLATFORM_CUT = {
  figure: 45,
  text: 'of the ad revenue from your long-form videos is kept by YouTube. On Shorts, it keeps 55%.',
  sources: [
    { label: 'YouTube Help, YouTube Partner Program revenue shares', url: 'https://support.google.com/youtube/answer/72902' },
    { label: 'YouTube Help, Shorts monetization policies', url: 'https://support.google.com/youtube/answer/12504220' },
  ] as Source[],
};

/** One creator, word for word, with their community and thread (pains.jsonl). */
export const CREATOR_QUOTE = {
  text: 'I was making $2,000/month from YouTube Shorts, then overnight, every video dropped to 0 views',
  community: 'r/PartneredYoutube',
  url: 'https://reddit.com/r/PartneredYoutube/comments/1oj6ymj/i_was_making_2000month_from_youtube_shorts_then/',
};

/** Membership and Content Pass, side by side, in plain words (no investment framing). Resale terms match /pricing. */
export const PASS_VS_MEMBERSHIP = [
  { label: 'How fans pay', membership: 'Every month', pass: 'Once, by card' },
  { label: 'When you are paid', membership: 'Month by month, while they stay', pass: 'Upfront, when they buy' },
  { label: 'How long access lasts', membership: 'Until they stop paying', pass: 'For good' },
  {
    label: 'Passing it on',
    membership: 'Not possible',
    pass: 'If you allow it, a fan can sell their pass to another fan. You get 5% of every resale.',
  },
];

/** The questions a creator asks before signing up, answered with the same facts as /pricing. */
export function homeFaq(offer: HomeOffer): { question: string; answer: string }[] {
  const trial = offer.trialDays
    ? `Yes: a ${offer.trialDays}-day free trial${offer.fromPrice ? `, then plans start at ${offer.fromPrice} a month` : ''}. You can cancel in one click from Settings before it ends.`
    : 'AI Thumbnails is a monthly or yearly plan. See the pricing page for current plans.';
  return [
    {
      question: 'Are the free tools really free?',
      answer:
        'Yes. The browser tools (size checker, resizer, preview, A/B tester, title checker, fonts, backgrounds, downloader, banner checker) cost $0 and need no account. The channel audit is also free during the beta.',
    },
    { question: 'Can I try AI Thumbnails for free?', answer: trial },
    {
      question: 'When can I sell with Content Pass?',
      answer: 'Content Pass is not open yet. It is the next tool we are launching. The Content Pass page explains how it will work.',
    },
    {
      question: 'What will Content Pass cost me?',
      answer:
        'Nothing upfront and no monthly fee. You keep 90% of every sale (Base.Tube takes 10%), and 5% of every resale if you allow fans to resell.',
    },
  ];
}
