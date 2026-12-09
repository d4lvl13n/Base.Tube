import Link from 'next/link';
import { getImageProps } from 'next/image';
import { PenLine } from 'lucide-react';
import { Reveal, RevealHeading } from './reveal';
import { DEMO, type HomeOffer } from './content';

function img(src: string, sizes: string, width = 640, height = 360) {
  return getImageProps({ src, alt: '', width, height, sizes, loading: 'lazy', decoding: 'async' }).props;
}

/**
 * AI Thumbnails in one picture: the video link, the three ideas (the first large), and a one-sentence
 * edit typed over the first idea, which then changes (a CSS loop; the edited idea, still, under
 * reduced motion). The images and the channel are the AI Thumbnails page's demo (an invented channel).
 */
function StudioSketch() {
  const [first, second, third] = DEMO.ideas;
  return (
    <div className="hp-sketch" aria-hidden="true">
      <div className="hp-sketch-input">
        {/* eslint-disable-next-line @next/next/no-img-element -- see img() */}
        <img {...img(DEMO.face, '32px', 64, 64)} alt="" className="hp-sketch-face" />
        <span className="hp-sketch-channel">{DEMO.channel}</span>
        <span className="hp-sketch-link">youtube.com/watch?v=… Cafe latte art at home</span>
      </div>
      <div className="hp-sketch-ideas">
        <div className="hp-sketch-idea hp-sketch-idea--main">
          {/* eslint-disable-next-line @next/next/no-img-element -- see img() */}
          <img {...img(first.src, '(min-width: 1024px) 460px, 64vw')} alt="" />
          {'edited' in first && (
            // eslint-disable-next-line @next/next/no-img-element -- see img()
            <img {...img(first.edited, '(min-width: 1024px) 460px, 64vw')} alt="" className="hp-sketch-edited" />
          )}
          <span className="hp-sketch-edit">
            <PenLine width={14} height={14} aria-hidden="true" />
            <span className="hp-sketch-edit-text">{DEMO.edit}</span>
          </span>
          <span className="hp-sketch-num">1</span>
        </div>
        <div className="hp-sketch-idea">
          {/* eslint-disable-next-line @next/next/no-img-element -- see img() */}
          <img {...img(second.src, '(min-width: 1024px) 220px, 30vw')} alt="" />
          <span className="hp-sketch-num">2</span>
        </div>
        <div className="hp-sketch-idea">
          {/* eslint-disable-next-line @next/next/no-img-element -- see img() */}
          <img {...img(third.src, '(min-width: 1024px) 220px, 30vw')} alt="" />
          <span className="hp-sketch-num">3</span>
        </div>
      </div>
    </div>
  );
}

/** The free tools, short enough to take in at a glance: what it is, what it costs, a few names. */
const FREE = [
  {
    href: '/tools',
    name: 'Free browser tools',
    tag: '$0 · no account',
    text: 'Check a thumbnail before you publish.',
    chips: ['Size checker', 'Feed preview', 'A/B tester', 'Title checker'],
  },
  {
    href: '/youtube-channel-audit',
    name: 'Channel audit',
    tag: 'Free in beta',
    text: 'What to fix first on your channel’s thumbnails and titles.',
    chips: null,
  },
];

/**
 * The tools a creator can use today (the "#tools" anchor). AI Thumbnails leads, large, with its own
 * way into the app (the free trial); the free tools follow as two short cards.
 */
export default function Tools({ offer }: { offer: HomeOffer }) {
  return (
    <section id="tools" className="hp-section hp-tools" aria-labelledby="home-tools-title">
      <div className="hp-wrap">
        <RevealHeading id="home-tools-title" className="lp-heading hp-h2" lines={[['Make every video'], [{ accent: 'worth the click.' }]]} />

        <article className="hp-way hp-pillar hp-lead-tool">
          <Reveal className="hp-way-text">
            <p className="hp-tool-eyebrow">
              AI Thumbnails
              {offer.trialDays && <span className="hp-tag hp-tag--on">{offer.trialDays}-day free trial</span>}
            </p>
            <h3 className="hp-h3">Three thumbnail ideas for every video.</h3>
            <p className="hp-way-lead">With your face and your channel’s style. Change any of them in one sentence.</p>
            <div className="hp-actions hp-lead-actions">
              {offer.trialUrl ? (
                <a href={offer.trialUrl} className="hp-btn hp-btn-primary lp-btn-primary">
                  Start free trial
                </a>
              ) : (
                <Link href="/ai-thumbnails" className="hp-btn hp-btn-primary lp-btn-primary">
                  Try AI Thumbnails
                </Link>
              )}
              <Link href="/ai-thumbnails" className="hp-btn hp-btn-ghost">
                See how it works
              </Link>
            </div>
            {offer.fromPrice && (
              <p className="hp-lead-price">
                {offer.trialDays ? 'Then plans' : 'Plans'} from {offer.fromPrice} a month.{' '}
                <Link href="/pricing" className="hp-inline-link">
                  Pricing
                </Link>
              </p>
            )}
          </Reveal>
          <Reveal delay={0.15} className="hp-way-visual">
            <StudioSketch />
          </Reveal>
        </article>

        <div className="hp-free">
          {FREE.map((tool) => (
            <Link key={tool.name} href={tool.href} className="hp-free-card">
              <span className="hp-free-head">
                <span className="hp-free-name">{tool.name}</span>
                <span className="hp-tag">{tool.tag}</span>
              </span>
              <span className="hp-free-text">{tool.text}</span>
              {tool.chips && (
                <span className="hp-chips">
                  {tool.chips.map((chip) => (
                    <span key={chip} className="hp-chip">
                      {chip}
                    </span>
                  ))}
                  <span className="hp-chip hp-chip--more">+6 more</span>
                </span>
              )}
              <span className="hp-free-go" aria-hidden="true">
                →
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
