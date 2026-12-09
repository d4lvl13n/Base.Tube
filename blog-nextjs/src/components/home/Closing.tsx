import Link from 'next/link';
import { homeFaq, type HomeOffer } from './content';
import { Reveal, RevealHeading } from './reveal';

/** The questions a creator asks before signing up (same facts as /pricing), as native disclosure rows. */
export function Faq({ offer }: { offer: HomeOffer }) {
  return (
    <section className="hp-section hp-faq" aria-labelledby="home-faq-title">
      <div className="hp-wrap">
        <h2 id="home-faq-title" className="lp-heading hp-faq-title">
          Questions
        </h2>
        <div className="hp-faq-list">
          {homeFaq(offer).map((item) => (
            <details key={item.question} className="hp-faq-item">
              <summary>{item.question}</summary>
              <p>{item.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

/** The close: start with what is free, then the paid tool, both on this site and in the same tab. */
export function FinalCall({ offer }: { offer: HomeOffer }) {
  return (
    <section className="hp-section hp-final" aria-labelledby="home-final-title">
      <div className="hp-wrap">
        <RevealHeading id="home-final-title" className="lp-display hp-final-title" lines={[['Start free.'], [{ accent: 'Grow from there.' }]]} />
        <Reveal delay={0.2}>
          <p className="hp-final-sub">
            Check your thumbnails and titles for free, no account needed. When you want new thumbnails in your style, try AI
            Thumbnails{offer.trialDays ? ` free for ${offer.trialDays} days` : ''}.
          </p>
          <div className="hp-actions">
            <Link href="/tools" className="hp-btn hp-btn-primary lp-btn-primary">
              Try the free tools
            </Link>
            <Link href="/ai-thumbnails" className="hp-btn hp-btn-ghost">
              See AI Thumbnails
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
