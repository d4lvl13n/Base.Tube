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

/**
 * The tools a creator can use today (the "#tools" anchor): free first, then the paid one, each with
 * what it costs. AI Thumbnails is one tool among them, not the page's lead.
 */
export default function Tools({ offer }: { offer: HomeOffer }) {
  const tools = [
    {
      href: '/tools',
      name: 'Free browser tools',
      tag: '$0 · no account',
      text: 'Check size, crop, preview, test variants, title length and the best frame before you publish. In your browser, nothing uploaded.',
    },
    {
      href: '/youtube-channel-audit',
      name: 'Channel audit',
      tag: 'Free in beta',
      text: 'A review of your channel’s thumbnails and titles, with what to change first.',
    },
    {
      href: '/ai-thumbnails',
      name: 'AI Thumbnails',
      tag: offer.trialDays ? `${offer.trialDays}-day free trial` : null,
      text: 'Three thumbnail ideas for every video, with your face and your channel’s style. Change any of them in one sentence.',
    },
  ];
  return (
    <section id="tools" className="hp-section hp-tools" aria-labelledby="home-tools-title">
      <div className="hp-wrap">
        <RevealHeading id="home-tools-title" className="lp-heading hp-h2" lines={[['Tools you can use'], [{ accent: 'today.' }]]} />

        <article className="hp-way hp-pillar">
          <Reveal className="hp-way-text">
            <h3 className="hp-h3">Get more clicks</h3>
            <p className="hp-way-lead">Better thumbnails and titles, checked before you publish.</p>
            <ul className="hp-grow">
              {tools.map((tool) => (
                <li key={tool.name}>
                  <Link href={tool.href} className="hp-tool">
                    <span className="hp-tool-name">
                      {tool.name}
                      {tool.tag && <span className="hp-tag">{tool.tag}</span>}
                    </span>
                    <span className="hp-tool-text">{tool.text}</span>
                  </Link>
                </li>
              ))}
            </ul>
            {offer.fromPrice && (
              <p className="hp-way-body">
                AI Thumbnails plans start at {offer.fromPrice} a month.{' '}
                <Link href="/pricing" className="hp-inline-link">
                  See pricing
                </Link>
              </p>
            )}
          </Reveal>
          <Reveal delay={0.15} className="hp-way-visual">
            <StudioSketch />
          </Reveal>
        </article>
      </div>
    </section>
  );
}
