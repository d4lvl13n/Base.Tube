import type {Metadata} from 'next';
import Link from 'next/link';
import NavBar from '@/components/v2/NavBar';
import Footer from '@/components/v2/Footer';
import Gallery from './Gallery';
import s from './plugin.module.css';

export function details(fr:boolean): Metadata {
  return {
    title:fr?'Miniatures YouTube dans ChatGPT et Codex':'YouTube thumbnails in ChatGPT and Codex',
    description:fr?'Comparez trois miniatures, examinez une chaîne publique et enregistrez votre choix dans Base.Tube.':
      'Compare thumbnail designs, review a public channel and save the version you want to test in Base.Tube.',
    alternates:{canonical:fr?'/chatgpt/fr':'/chatgpt',languages:{en:'/chatgpt',fr:'/chatgpt/fr'}},
  };
}

function directory() {
  const value = process.env.BASETUBE_OPENAI_LISTING_URL;
  if (!value) return null;
  const url = new URL(value);
  if (!['https://chatgpt.com','https://openai.com'].includes(url.origin) || url.pathname==='/' ||
    url.username || url.password || url.search || url.hash) throw new Error('Review the approved OpenAI listing URL.');
  return url.href;
}

export default function Landing({fr=false}:{fr?:boolean}) {
  const listing=directory();
  const t=(en:string,frText:string)=>fr?frText:en;
  const prompts=[
    [t('Check a design','Examiner une miniature'),
     t('Show this image at phone size. Does the time badge hide anything important?', 'Montre cette image sur téléphone. Est-ce que la durée masque un élément important ?'),
     t('Attach a still image or share a public YouTube video link. Ask for a critique to get a suggested edit.', 'Joignez une image fixe ou le lien public d’une vidéo YouTube. Demandez une critique pour obtenir une piste de retouche.')],
    [t('Compare a set','Comparer des variantes'),
     t('Which of these three thumbnails would you test first for “Can a €2 coffee beat a €20 coffee?”','Laquelle de ces trois miniatures tester en premier pour « Un café à 2 € peut-il battre un café à 20 € » ?'),
     t('Attach two or three images in order. A recommendation is a hypothesis. Only your audience can tell you what works.', 'Joignez deux ou trois images dans l’ordre. La recommandation reste une hypothèse à vérifier auprès de votre audience.')],
    [t('Review a channel','Examiner une chaîne'),
     t('Audit the public titles and thumbnails on my channel. Save the report and show me one change to test.', 'Analyse les titres et les miniatures publics de ma chaîne. Enregistre le rapport et propose un changement à tester.'),
     t('Include a channel link or handle. Connect Base.Tube, then refresh the saved audit to read the results.', 'Ajoutez le lien ou le @ de la chaîne. Connectez Base.Tube et actualisez le rapport pour lire le résultat.')],
  ];
  return <div className="v2-root">
    <NavBar/>
    <main className={s.page} lang={fr?'fr':'en'}>
      <div className={s.top}>
        <span>Base.Tube Thumbnail Studio</span>
        <Link href={fr?'/chatgpt':'/chatgpt/fr'} lang={fr?'en':'fr'}>{fr?'English':'Français'}</Link>
      </div>
      <section className={s.hero}>
        <div>
          <h1>{t('Which thumbnail would you ', 'Quelle miniature ')}<em>{t('test first?', 'tester en premier ?')}</em></h1>
          <p>{t('Compare up to three versions in ChatGPT. Check what viewers can read on a phone, then save your pick as a private Studio project.',
            'Comparez jusqu’à trois versions dans ChatGPT. Vérifiez ce qui reste lisible sur téléphone et enregistrez votre choix dans un projet Studio privé.')}</p>
          <div className={s.links}>
            {listing && <a className="v2-btn v2-btn-primary" href={listing}>{t('View plugin','Voir le plugin')} ↗</a>}
            <a className={'v2-btn '+(listing?'v2-btn-ghost':'v2-btn-primary')} href="#prompts">{t('Example prompts','Exemples de demandes')} ↓</a>
          </div>
          <small>{listing?t('Also available as structured results in Codex.', 'Résultats structurés également disponibles dans Codex.'):
            t('Directory listing pending. Try the sample on this page.', 'Publication dans l’annuaire en attente. Essayez l’exemple sur cette page.')}</small>
        </div>
        <Gallery fr={fr}/>
      </section>
      <section id="prompts" className={s.section}>
        <h2>{t('Three ways to start','Trois façons de commencer')}</h2>
        {prompts.map(([title,prompt,note],i)=><article key={title}>
          <h3><span>0{i+1}</span> {title}</h3>
          <div><blockquote>{prompt}</blockquote><p>{note}</p></div>
        </article>)}
      </section>
      <section id="help" className={s.section}>
        <h2>{t('Using the plugin','Utiliser le plugin')}</h2>
        {[
          [t('How do I connect?', 'Comment me connecter ?'),t('After installation, choose Base.Tube in a supported client. Preview, review and comparison work without a Base.Tube login. Use JPEG, PNG or WebP up to 10 MiB and 40 megapixels each. If your client cannot send files, use a public video link for a single preview or review. Codex can read results without a visual card.',
            'Après installation, choisissez Base.Tube dans un client compatible. Aperçu, critique et comparaison sont accessibles sans compte Base.Tube. Joignez des JPEG, PNG ou WebP de 10 Mio et 40 mégapixels maximum chacun. Sans pièces jointes, utilisez un lien vidéo public pour un aperçu ou une critique. Codex peut lire le résultat sans carte visuelle.')],
          [t('Will this spend credits?', 'Combien de crédits sont utilisés ?'),t('Plugin tools use no Studio credits. Free analysis limits apply. If the limit is reached, measurements can still be shown. Choosing a letter never saves an image. Ask to save your brief and file, then review the cost of any generation separately in Studio.',
            'Le plugin ne débite aucun crédit Studio. Les analyses gratuites ont des limites. Les mesures peuvent rester accessibles une fois le plafond atteint. Choisir une lettre n’enregistre rien. Demandez explicitement la sauvegarde, puis vérifiez séparément le coût de toute génération dans le Studio.')],
          [t('What is saved?', 'Quelles données sont conservées ?'),t('Base.Tube processes one-off thumbnails in memory. An AI critique sends reduced images, measurements and your supplied title or goal to OpenAI. A channel audit reads public information only and saves a report to your account. Saving a private project can store the entire attached image. No video is published.',
            'Base.Tube traite les miniatures ponctuelles en mémoire. La critique IA transmet à OpenAI les aperçus réduits, mesures, titre ou objectif fournis. L’audit porte sur des données publiques et conserve un rapport dans votre compte. Un projet privé peut enregistrer toute l’image jointe. Aucune vidéo n’est publiée.')],
          [t('How do I remove access?', 'Comment retirer l’accès ?'),t('Disconnect Base.Tube in your client. This stops access through the connection. For deletion of saved data or help with an interrupted request, contact support from the email associated with your account. Never send a password, token or temporary file link.',
            'Déconnectez Base.Tube dans votre client. Pour effacer des données enregistrées ou signaler une interruption, écrivez à l’assistance depuis l’adresse de votre compte. N’envoyez aucun mot de passe, jeton ou lien temporaire.')],
        ].map(([question,answer])=><details key={question}><summary>{question}</summary><p>{answer}</p></details>)}
        <div className={s.links}>
          <span>{t('This plugin is published by Codolie labs sl.', 'Ce plugin est édité par Codolie labs sl.')}</span>
          <a href="mailto:support@base.tube">support@base.tube</a>
          <Link href="/privacy-policy#plugin">{t('Privacy','Confidentialité')}</Link>
          <Link href="/terms-and-conditions#plugin">{t('Terms','Conditions')}</Link>
        </div>
        <div className={s.links}><Link href="/youtube-channel-audit">YouTube Channel Audit →</Link><Link href="/ai-thumbnails">AI Thumbnail Studio →</Link></div>
      </section>
    </main>
    <Footer/>
  </div>;
}
