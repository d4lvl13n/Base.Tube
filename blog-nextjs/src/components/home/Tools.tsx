import Link from 'next/link';
import { FREE_SIGNUP_URL } from '@/components/ai-thumbnails/catalog';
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

/** The free tools, in plain words: what each does and where it starts. */
const FREE = [
  {
    href: '/tools',
    name: 'Free browser tools',
    text: 'Check a thumbnail before you publish: size, feed preview, A/B test, title length and 6 more. No account, nothing uploaded.',
    action: 'Open the tools',
  },
  {
    href: '/youtube-channel-audit',
    name: 'Channel audit',
    text: 'A review of your channel’s thumbnails and titles, with what to fix first. Free during the beta.',
    action: 'Audit my channel',
  },
];

/**
 * The tools a creator can use today (the "#tools" anchor). AI Thumbnails leads, large, with its own
 * way into the app (a free account). The free tools follow as one ruled row: a large $0 in the
 * page's figure style, then the two tools side by side. No boxes.
 */
export default function Tools({ offer }: { offer: HomeOffer }) {
  return (
    <section id="tools" className="hp-section hp-tools" aria-labelledby="home-tools-title">
      <div className="hp-wrap">
        <RevealHeading id="home-tools-title" className="lp-heading hp-h2" lines={[['Make every video'], [{ accent: 'worth the click.' }]]} />

        <article className="hp-way hp-pillar hp-lead-tool">
          <Reveal className="hp-way-text">
            <p className="hp-tool-eyebrow">
              <span className="hp-tool-eyebrow-name">AI Thumbnails</span>
              {offer.welcome ? ` · ${offer.welcome.credits} free credits` : ''}
            </p>
            <h3 className="hp-h3">Three thumbnail ideas for every video.</h3>
            <p className="hp-way-lead">With your face and your channel’s style. Change any of them in one sentence.</p>
            <div className="hp-actions hp-lead-actions">
              {offer.welcome ? (
                <a href={FREE_SIGNUP_URL} className="hp-btn hp-btn-primary lp-btn-primary">
                  Start free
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
                {offer.welcome ? 'No card needed. ' : ''}Paid plans from {offer.fromPrice} a month.{' '}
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

        <Reveal y={16} className="hp-free">
          <div className="hp-free-price">
            <p className="hp-figure">$0</p>
            <p className="hp-free-note">Two tools, free to use today.</p>
          </div>
          {FREE.map((tool) => (
            <div key={tool.name} className="hp-free-item">
              <h3 className="hp-free-name">{tool.name}</h3>
              <p className="hp-free-text">{tool.text}</p>
              <Link href={tool.href} className="hp-link hp-free-link">
                {tool.action}
              </Link>
            </div>
          ))}
        </Reveal>
      </div>
    </section>
  );
}
