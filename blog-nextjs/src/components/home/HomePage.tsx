// The home page (/): Base.Tube is a set of tools for YouTube creators. The hero says it in one line,
// with two ways in (the tools available today, and Content Pass, coming soon) and what it costs right
// under them. Then the tools you can use today, Content Pass as the next tool (why it exists, in one
// sourced number and one creator's words, and what it will do), the questions creators ask first, and
// a close that starts with what is free. Same visual language as /ai-thumbnails (Archivo, the orange
// accent, near-black), in solid colour. All copy is in the server's HTML; motion stops under
// prefers-reduced-motion.
import { archivo } from './fonts';
import Footer from '@/components/v2/Footer';
import NavBar from '@/components/v2/NavBar';
import { Faq, FinalCall } from './Closing';
import type { HomeOffer } from './content';
import Hero from './Hero';
import Pillars from './Pillars';
import Tools from './Tools';

// Without scripts, the scroll reveals never run: show everything as it ends.
const NO_SCRIPT_STYLE =
  '<style>.hp .lp-words .lp-word,.hp .lp-reveal{opacity:1!important;transform:none!important;filter:none!important}</style>';

export default function HomePage({ offer }: { offer: HomeOffer }) {
  return (
    <div className={`v2-root hp ${archivo.variable}`}>
      <noscript dangerouslySetInnerHTML={{ __html: NO_SCRIPT_STYLE }} />
      <NavBar />
      <main>
        <Hero offer={offer} />
        <Tools offer={offer} />
        <Pillars />
        <Faq offer={offer} />
        <FinalCall offer={offer} />
      </main>
      <Footer />
    </div>
  );
}
