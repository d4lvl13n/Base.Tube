import Link from 'next/link';
import { getImageProps } from 'next/image';
import { CountUp, OnSeen, Reveal, RevealHeading } from './reveal';
import { BUYERS, CREATOR_QUOTE, DEMO, PASS_VS_MEMBERSHIP, PLATFORM_CUT } from './content';

function img(src: string, sizes: string, width = 640, height = 360) {
  return getImageProps({ src, alt: '', width, height, sizes, loading: 'lazy', decoding: 'async' }).props;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** The month the fan in the picture stops paying (an illustration, not a statistic). */
const STOPS_AFTER = 7;

/** A Content Pass as a ticket: the example is the demo channel's course (invented, and labelled so). */
function PassTicket() {
  return (
    <div className="hp-ticket" aria-hidden="true">
      <div className="hp-ticket-art">
        {/* eslint-disable-next-line @next/next/no-img-element -- next/image's getImageProps: an optimized <img> without a client component */}
        <img {...img(DEMO.ideas[2].src, '(min-width: 1024px) 400px, 86vw')} alt="" />
        <span className="hp-ticket-badge">Example pass</span>
      </div>
      <div className="hp-ticket-body">
        <p className="hp-ticket-title">Latte art at home: the full course</p>
        <p className="hp-ticket-by">{DEMO.channel}</p>
      </div>
      <div className="hp-ticket-stub">
        <span>Paid once</span>
        <span>Watch now</span>
        <span>Yours for good</span>
      </div>
    </div>
  );
}

/** An example buyer list: every sale is a person, by name (invented names, labelled "Example"). */
function BuyerList() {
  return (
    <div className="hp-buyers">
      <div className="hp-buyers-head">
        <span>Your buyers</span>
        <span className="hp-buyers-tag">Example</span>
      </div>
      <ul>
        {BUYERS.map((buyer, index) => {
          const face = buyer.face
            ? getImageProps({ src: buyer.face, alt: '', width: 40, height: 40, unoptimized: true, loading: 'lazy', decoding: 'async' }).props
            : null;
          return (
            <li key={buyer.name} className="hp-buyer" style={{ ['--i' as string]: String(index) }}>
              {face ? (
                // eslint-disable-next-line @next/next/no-img-element -- a 40px avatar, served as is
                <img {...face} alt="" className="hp-buyer-face" />
              ) : (
                <span className="hp-buyer-face hp-buyer-initial" style={{ background: buyer.tint }} aria-hidden="true">
                  {buyer.name[0]}
                </span>
              )}
              <span className="hp-buyer-name">{buyer.name}</span>
              <span className="hp-buyer-bought">{buyer.bought}</span>
              <span className="hp-buyer-paid">Paid once</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** A membership drawn as monthly payments that stop, next to a pass drawn as one payment that lasts; then the same in words. */
function PassVsMembership() {
  return (
    <div className="hp-compare-wrap">
      <div className="hp-bars">
        <div className="hp-bar-row" aria-hidden="true">
          <span className="hp-bar-label">Membership</span>
          <span className="hp-bar hp-bar--months">
            {MONTHS.map((month, index) => (
              <span key={month} className={`hp-month ${index < STOPS_AFTER ? 'is-paid' : 'is-gone'}`}>
                {month}
              </span>
            ))}
          </span>
          <span className="hp-bar-note">Access ends when payments stop</span>
        </div>
        <div className="hp-bar-row" aria-hidden="true">
          <span className="hp-bar-label">Content Pass</span>
          <span className="hp-bar hp-bar--pass">
            <span className="hp-pass-paid">Paid once</span>
          </span>
          <span className="hp-bar-note hp-bar-note--on">Access for good</span>
        </div>
      </div>
      <table className="hp-compare">
        <caption className="hp-sr">Membership and Content Pass compared</caption>
        <thead>
          <tr>
            <td />
            <th scope="col">Membership</th>
            <th scope="col">Content Pass</th>
          </tr>
        </thead>
        <tbody>
          {PASS_VS_MEMBERSHIP.map((row) => (
            <tr key={row.label}>
              <th scope="row">{row.label}</th>
              <td data-label="Membership">{row.membership}</td>
              <td data-label="Content Pass">{row.pass}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Content Pass, the next tool (not open yet, and said so): why it exists in one sourced number and one
 * creator's words, then what it will do (sell directly, with the membership comparison right under it;
 * know your buyers). Every product picture is an invented example, labelled so.
 */
export default function Pillars() {
  return (
    <section id="content-pass" className="hp-section hp-pillars" aria-labelledby="home-pillars-title">
      <div className="hp-wrap">
        <p className="hp-soon hp-soon--block">Coming soon</p>
        <RevealHeading id="home-pillars-title" className="lp-heading hp-h2" lines={[['Next: sell straight'], [{ accent: 'to your fans.' }]]} />
        <Reveal delay={0.1}>
          <p className="hp-case-intro">
            On a platform, you are the tenant. It sets the cut, decides who sees your next video, and keeps the list of who watched.
          </p>
        </Reveal>

        <div className="hp-why">
          <div className="hp-rent-item">
            <p className="hp-figure">
              <CountUp value={PLATFORM_CUT.figure} suffix="%" />
            </p>
            <p className="hp-rent-text">{PLATFORM_CUT.text}</p>
            <p className="hp-sources">
              {PLATFORM_CUT.sources.map((source) => (
                <a key={source.url} href={source.url} target="_blank" rel="noopener noreferrer" className="hp-source">
                  Source: {source.label}
                </a>
              ))}
            </p>
          </div>
          <figure className="hp-quote">
            <blockquote cite={CREATOR_QUOTE.url}>
              <p>“{CREATOR_QUOTE.text}”</p>
            </blockquote>
            <figcaption>
              <a href={CREATOR_QUOTE.url} target="_blank" rel="noopener noreferrer" className="hp-source">
                A creator on {CREATOR_QUOTE.community}, Reddit
              </a>
            </figcaption>
          </figure>
        </div>

        <article className="hp-way hp-pillar">
          <Reveal className="hp-way-text">
            <h3 className="hp-h3">Sell directly</h3>
            <p className="hp-way-lead">
              Sell your films, courses and archives straight to your fans with a <strong>Content Pass</strong>.
            </p>
            <p className="hp-way-body">
              Fans will pay once by card, watch straight away and keep access for good. You are paid upfront and keep 90%.
            </p>
          </Reveal>
          {/* The pass is issued as it comes into view: it slides out, then its stub tears off. */}
          <OnSeen className="hp-way-visual hp-pillar-ticket hp-issue" amount={0.45}>
            <PassTicket />
          </OnSeen>
        </article>

        <Reveal y={16} className="hp-compare-block">
          <h3 className="hp-compare-title">Membership or Content Pass?</h3>
          <PassVsMembership />
        </Reveal>

        <article className="hp-way hp-pillar">
          <Reveal className="hp-way-text">
            <h3 className="hp-h3">Know your buyers</h3>
            <p className="hp-way-lead">
              Fans buy from you, not from a platform: <strong>the relationship and the buyer list are yours.</strong>
            </p>
            <p className="hp-way-body">What they buy stays in their library for good, like a film they bought.</p>
            <Link href="/content-pass" className="hp-link">
              How Content Pass will work
            </Link>
          </Reveal>
          {/* The list fills in, sale after sale, as it comes into view. */}
          <OnSeen className="hp-way-visual hp-sales" amount={0.45}>
            <BuyerList />
          </OnSeen>
        </article>
      </div>
    </section>
  );
}
