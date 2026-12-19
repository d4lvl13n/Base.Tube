/* eslint-disable @next/next/no-img-element -- Embedded data URLs in a sandbox without an image proxy. */
import { useContext, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  Maximize2,
  Minimize2,
  Monitor,
  Moon,
  RotateCcw,
  Shuffle,
  Smartphone,
  Sun,
} from 'lucide-react';
import { file, previews, videoUrl, type Project, type Review, type Variant } from './contracts';
import { app, Host, Notices, Open, useText } from './host';
import { Editor, Saved, useIntent } from './project';
import { BADGE_ZONE, FEED_DARK, FEED_LIGHT } from './metrics';

function sourceUrl(raw: unknown) {
  if (typeof raw !== 'string') return;
  try {
    const url = new URL(raw);
    if (url.protocol !== 'https:' || url.port || url.username || url.password) return;
    const site = url.hostname.replace(/^(www|m)\./, '');
    const id =
      site === 'youtu.be'
        ? url.pathname.slice(1).replace(/\/$/, '')
        : site === 'youtube.com'
          ? url.pathname === '/watch'
            ? url.searchParams.get('v')
            : url.pathname.match(/^\/(?:embed|v)\/([\w-]{11})\/?$/)?.[1]
          : null;
    const link = 'https://www.youtube.com/watch?v=' + id;
    if (videoUrl.test(link)) return link;
  } catch {
    /* No attribution link for an invalid source. */
  }
}

function Measurements({ item }: { item: Variant }) {
  const t = useText();
  const labels = {
    brightness: t('Brightness', 'Luminosité'),
    tonalRange: t('Tonal range', 'Écart des tons'),
    glanceRange: t('Range after blur', 'Écart après flou'),
    saturation: t('Saturation', 'Saturation'),
    edgeDark: t('Edges blending into dark', 'Bords fondus sur fond sombre'),
    edgeLight: t('Edges blending into light', 'Bords fondus sur fond clair'),
    badgeDetail: t('Detail under duration vs. average', 'Détail sous la durée / moyenne'),
  };
  return (
    <details>
      <summary>
        {item.label} · {item.width} × {item.height} · {t('Measurements', 'Mesures')}
      </summary>
      <dl>
        {(Object.keys(labels) as Array<keyof typeof labels>).map((key) => (
          <div key={key}>
            <dt>{labels[key]}</dt>
            <dd>
              {key === 'badgeDetail'
                ? item.stats[key].toLocaleString(document.documentElement.lang, {
                    maximumFractionDigits: 2,
                  }) + '×'
                : Math.round(item.stats[key]) + (key.startsWith('edge') ? '%' : ' / 100')}
            </dd>
          </div>
        ))}
      </dl>
    </details>
  );
}

function Details({ data }: { data: Review }) {
  const t = useText();
  const items = data.variants ?? [data.variant!];
  return (
    <div className="lines">
      {data.analysis === 'complete' &&
        (data.findings.length > 0 || data.strengths.length > 0 || data.nextTest) && (
          <details>
            <summary>{t('What to keep and what to change', 'À garder et à changer')}</summary>
            {data.strengths.map((point, i) => (
              <p key={i}>{point}</p>
            ))}
            {data.findings.map((f, i) => (
              <div className="finding" key={i}>
                <strong>
                  {i + 1}. {f.label} ·{' '}
                  {f.evidence === 'measurement'
                    ? t('Measurement', 'Mesure')
                    : f.evidence === 'brief_comparison'
                      ? t('Brief check', 'Consigne')
                      : t('Observation', 'Observation')}
                </strong>
                <p>{f.observation}</p>
                {f.hypothesis && (
                  <p>
                    <b>{t('Hypothesis', 'Hypothèse')}</b> · {f.hypothesis}
                  </p>
                )}
                <p>
                  <b>{t('Change', 'Modifier')}</b> · {f.change}
                </p>
                {!!f.preserve.length && (
                  <p>
                    <b>{t('Keep', 'Garder')}</b> · {f.preserve.join(', ')}
                  </p>
                )}
              </div>
            ))}
            {data.nextTest && (
              <p>
                <b>{t('Next test', 'Prochain test')}</b> · {data.nextTest}
              </p>
            )}
          </details>
        )}
      {items.map((item) => (
        <Measurements item={item} key={item.label} />
      ))}
    </div>
  );
}

function randomOrder(length: number) {
  const possible =
    length === 2
      ? [[1, 0]]
      : [
          [0, 2, 1],
          [1, 0, 2],
          [1, 2, 0],
          [2, 0, 1],
          [2, 1, 0],
        ];
  return possible[Math.floor(Math.random() * possible.length)];
}

export function Thumbnail({ data }: { data: Review }) {
  const t = useText();
  const { meta, input, context } = useContext(Host);
  const items = data.variants ?? [data.variant!];
  const compare = items.length > 1;
  const [picked, pick] = useState(compare ? -1 : 0);
  const [order, setOrder] = useState<number[] | null>(null);
  const [phone, setPhone] = useState(true);
  const [mode, setMode] = useState('feed');
  const [dark, setDark] = useState<boolean>();
  const [badge, setBadge] = useState(true);
  const [edit, setEdit] = useState(false);
  const [textOnly, setTextOnly] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState<Project>();
  const [unsupported, setUnsupported] = useState(false);
  const requestKey = useIntent();
  const prepare = useRef<HTMLButtonElement>(null);
  const current = items[picked];
  const output = previews.safeParse(meta.previews).data ?? [];
  const yt =
    sourceUrl(input.youtubeUrl) ??
    data.warnings
      .filter((w) => w.startsWith('YouTube · '))
      .map((w) => sourceUrl(w.slice('YouTube · '.length)))
      .find(Boolean);
  const original = file.safeParse(
    compare
      ? Array.isArray(input.images)
        ? input.images[picked]
        : undefined
      : !yt && !input.youtubeUrl && data.titleOrigin !== 'youtube'
        ? input.image
        : undefined,
  ).data;
  const isDark = dark ?? context.theme === 'dark';
  const fullscreen = context.displayMode === 'fullscreen';
  const finding = data.findings.find((f) => f.label === current?.label);
  const direction = finding
    ? [
        finding.change,
        ...(finding.preserve.length ? [t('Keep', 'Garder') + ' ' + finding.preserve.join(', ')] : []),
      ].join('\n')
    : '';
  const recommendation = data.recommendation;
  const first = data.findings[0];
  const modes = [
    ['feed', t('Feed', 'Fil')],
    ['blur', t('Blur', 'Flou')],
    ['gray', t('Grayscale', 'Gris')],
    ['tiny', t('Tiny', 'Mini')],
  ];
  const notices = data.warnings.filter((value) => !yt || value !== 'YouTube · ' + yt);
  for (const item of items) {
    if (item.croppedTo16x9 && !data.warnings.some((s) => s.includes('16:9')))
      notices.push(
        item.label +
          ' · ' +
          t(
            'Simulated 16:9 crop. The original stays whole.',
            'Recadrage 16:9 simulé. L’original reste entier.',
          ),
      );
    if (item.belowHd) notices.push(item.label + ' · ' + t('Below 1280 × 720 px.', 'Moins de 1280 × 720 px.'));
  }
  if (saved) return <Saved value={saved} />;
  return (
    <section className="stack">
      <div>
        <h1>
          {data.analysis === 'measurements_only'
            ? t('Measurements only', 'Mesures seules')
            : compare
              ? recommendation
                ? t('Test ', 'Tester ') + recommendation.label + t(' first', ' en premier')
                : t('No clear preference', 'Aucune préférence nette')
              : data.analysis
                ? t('Thumbnail review', 'Analyse de la miniature')
                : t('Thumbnail preview', 'Aperçu de la miniature')}
        </h1>
        {recommendation ? (
          <>
            <p>{recommendation.reason}</p>
            <p className="muted">
              {t('Trade-off', 'Compromis')} · {recommendation.tradeoff}
            </p>
          </>
        ) : first ? (
          <p>{first.observation}</p>
        ) : (
          data.strengths[0] && <p>{data.strengths[0]}</p>
        )}
      </div>
      <div className="tools">
        <div role="group" aria-label={t('View', 'Vue')} className="row views">
          {modes.map(([value, label]) => (
            <button key={value} aria-pressed={mode === value} onClick={() => setMode(value)}>
              {label}
            </button>
          ))}
          <button aria-pressed={badge} onClick={() => setBadge(!badge)}>
            {t('Duration', 'Durée')}
          </button>
        </div>
        <div className="row">
          <button
            title={phone ? t('Show desktop', 'Voir sur ordinateur') : t('Show mobile', 'Voir sur mobile')}
            onClick={() => setPhone(!phone)}
          >
            {phone ? <Smartphone /> : <Monitor />}
            {phone ? t('Mobile', 'Mobile') : t('Desktop', 'Ordinateur')}
          </button>
          <button title={t('Dark feed', 'Fil sombre')} aria-pressed={isDark} onClick={() => setDark(!isDark)}>
            {isDark ? <Moon /> : <Sun />}
          </button>
          {compare && (
            <button
              title={order ? t('Restore original order', 'Rétablir l’ordre') : t('Shuffle', 'Mélanger')}
              onClick={() => setOrder(order ? null : randomOrder(items.length))}
            >
              {order ? <RotateCcw /> : <Shuffle />}
              {order ? t('Reset', 'Rétablir') : t('Shuffle', 'Mélanger')}
            </button>
          )}
          {compare && !unsupported && context.availableDisplayModes?.includes('fullscreen') && (
            <button
              title={
                fullscreen ? t('Exit fullscreen', 'Quitter le plein écran') : t('Fullscreen', 'Plein écran')
              }
              onClick={() =>
                app
                  .requestDisplayMode({ mode: fullscreen ? 'inline' : 'fullscreen' })
                  .catch(() => setUnsupported(true))
              }
            >
              {fullscreen ? <Minimize2 /> : <Maximize2 />}
            </button>
          )}
        </div>
      </div>
      <div
        className={'tray ' + mode + (phone ? ' phone' : ' desktop') + (compare ? ' multi' : ' solo')}
        style={{ background: isDark ? FEED_DARK : FEED_LIGHT, color: isDark ? FEED_LIGHT : FEED_DARK }}
        role="group"
        aria-label={t('Simulated feed', 'Fil simulé')}
      >
        {(order ?? items.map((_, i) => i)).map((index) => {
          const item = items[index];
          const src = output.find((p) => p.label === item.label)?.dataUrl;
          const observation = data.findings.find((f) => f.label === item.label)?.observation;
          const description = [
            t('Thumbnail ', 'Miniature ') + item.label,
            item.width + ' × ' + item.height,
            observation,
          ]
            .filter(Boolean)
            .join(' · ');
          const active = picked === index;
          const image = (
            <>
              <span className="picture">
                {src ? (
                  <img src={src} alt={compare ? '' : description} draggable={false} />
                ) : (
                  <span>{t('Preview unavailable', 'Aperçu indisponible')}</span>
                )}
                {badge && src && (
                  <span
                    className="badge"
                    aria-hidden="true"
                    style={{
                      right: (1 - BADGE_ZONE.x1) * 100 + '%',
                      bottom: (1 - BADGE_ZONE.y1) * 100 + '%',
                      width: (BADGE_ZONE.x1 - BADGE_ZONE.x0) * 100 + '%',
                      height: (BADGE_ZONE.y1 - BADGE_ZONE.y0) * 100 + '%',
                    }}
                  >
                    12:08
                  </span>
                )}
              </span>
              <span className="under">
                <span className="letter">
                  {item.label}
                  {compare && active && <Check />}
                </span>
                <span className="caption" dir="auto">
                  {data.title ?? t('No title', 'Sans titre')}
                </span>
              </span>
            </>
          );
          return compare ? (
            <button
              key={item.label}
              className="tile"
              disabled={busy}
              aria-pressed={active}
              aria-describedby={'description-' + item.label}
              onClick={() => {
                if (index !== picked) {
                  pick(index);
                  setEdit(false);
                  setTextOnly(false);
                }
              }}
            >
              <span className="sr">{t('Select ', 'Choisir ')}</span>
              {image}
              <span id={'description-' + item.label} hidden>
                {description}
              </span>
            </button>
          ) : (
            <div className="tile" key={item.label}>
              {image}
            </div>
          );
        })}
      </div>
      <div className="source row">
        {data.title ? (
          <small>
            {data.titleOrigin === 'youtube'
              ? t('Public YouTube title', 'Titre public YouTube')
              : t('Creator title', 'Titre fourni')}
          </small>
        ) : (
          <small>
            {t(
              'Add the title in chat to check the match.',
              'Ajoutez le titre dans la conversation pour vérifier la cohérence.',
            )}
          </small>
        )}
        {yt ? (
          <Open href={yt}>{t('Source on YouTube', 'Source sur YouTube')}</Open>
        ) : (
          <small>
            {compare ? t('Attached files', 'Fichiers fournis') : t('Attached image', 'Image fournie')}
          </small>
        )}
        {data.analysis === 'complete' && (
          <small>{t('AI suggestions · no CTR forecast', 'Suggestions IA · aucune prévision de CTR')}</small>
        )}
      </div>
      <Notices items={notices} />
      <div>
        {!current ? (
          <p>
            {t(
              'Select a thumbnail to prepare your own version.',
              'Choisissez une miniature pour préparer votre version.',
            )}
          </p>
        ) : edit ? (
          <Editor
            key={current.label}
            variant={current.label}
            title={data.title ?? ''}
            direction={direction}
            source={
              original && !textOnly
                ? { source: 'image', image: original, variantRef: current.variantRef }
                : { source: 'brief' }
            }
            onTextOnly={original && !textOnly ? () => setTextOnly(true) : undefined}
            requestKey={requestKey}
            setBusy={setBusy}
            onSaved={setSaved}
            onClose={() => {
              setEdit(false);
              setTextOnly(false);
              requestAnimationFrame(() => prepare.current?.focus());
            }}
          />
        ) : (
          <div className="stack">
            {!original && !yt && (
              <small>
                {t(
                  'To import the image, attach the chosen original in chat again. Only text can be saved here.',
                  'Pour importer l’image, joignez à nouveau l’original dans la conversation. Ici, seul le texte peut être enregistré.',
                )}
              </small>
            )}
            <button className="primary" ref={prepare} onClick={() => setEdit(true)}>
              {original
                ? t('Prepare in Studio', 'Préparer dans le Studio') + ' · ' + current.label
                : t('Prepare text brief', 'Préparer la consigne seule')}
              <ArrowRight />
            </button>
          </div>
        )}
      </div>
      <details className="more">
        <summary>
          {data.analysis === 'complete'
            ? t('Review and measurements', 'Analyse et mesures')
            : t('Measurements', 'Mesures')}
        </summary>
        {data.title && <p dir="auto">{data.title}</p>}
        <Details data={data} />
      </details>
    </section>
  );
}
