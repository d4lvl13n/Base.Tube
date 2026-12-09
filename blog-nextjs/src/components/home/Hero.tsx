import Link from 'next/link';
import NameField from './NameField';
import type { HomeOffer } from './content';

/**
 * The hero: Base.Tube is a set of tools for creators. Grow the channel today (free tools, the channel
 * audit, AI Thumbnails), own the audience next (Content Pass, coming soon). Two ways in, one per
 * goal, and what it costs right under them. Behind it, the field of fan names: grey and blurred, an
 * audience a platform keeps; orange, fans who buy from you. Everything marked data-hp-clear keeps the
 * field dim behind it, and a soft veil does the same, so the copy reads on every screen.
 */
export default function Hero({ offer }: { offer: HomeOffer }) {
  return (
    <section className="hp-hero" aria-labelledby="home-title">
      <NameField />
      <div className="hp-veil" aria-hidden="true" />
      <div className="hp-wrap hp-hero-inner">
        <h1 id="home-title" className="hp-h1 lp-display">
          <span className="hp-line" data-hp-clear="">
            Grow your channel.
          </span>{' '}
          <span className="hp-line lp-accent" data-hp-clear="">
            Own your audience.
          </span>
        </h1>
        <p className="hp-hero-sub" data-hp-clear="">
          Base.Tube is a set of tools for YouTube creators. Get more clicks today with free tools and AI thumbnails in your style. Next, sell your work{' '}
          <strong>straight to your fans.</strong>
        </p>
        <div className="hp-actions" data-hp-clear="">
          <a href="#tools" className="hp-btn hp-btn-primary lp-btn-primary">
            See the tools
          </a>
          <Link href="/content-pass" className="hp-btn hp-btn-ghost">
            Content Pass <span className="hp-soon">Coming soon</span>
          </Link>
        </div>
        <p className="hp-reassure" data-hp-clear="">
          Free tools, no account needed.
          {offer.trialDays ? ` AI Thumbnails: ${offer.trialDays}-day free trial.` : ''}
        </p>
        <p className="hp-field-key" data-hp-clear="" aria-hidden="true">
          <span className="hp-key-grey">Grey: viewers a platform keeps.</span>{' '}
          <span className="hp-key-orange">Orange: fans who buy from you.</span>
        </p>
      </div>
    </section>
  );
}
