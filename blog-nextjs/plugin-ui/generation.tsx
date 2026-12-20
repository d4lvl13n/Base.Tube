/* eslint-disable @next/next/no-img-element -- offline MCP component, no Next image proxy. */
import { useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Clock3,
  Download as DownloadIcon,
  ImageIcon,
  ZoomIn,
  ZoomOut,
  LockKeyhole,
  PencilLine,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { app, errorCode, Failure, Host, Notices, Open, useText } from './host';
import { useIntent } from './project';
import { readComposition, readFrame, readExport, type Download, type Frame, type Operation } from './generation-contracts';

type Selection = Operation['items'][number];
type Task = 'confirm' | 'refresh' | 'edit' | 'export';
type ErrorState = { task: Task; code: string };
type Action =
  | { task: 'confirm' | 'refresh' }
  | { task: 'export'; versionId: string }
  | { task: 'edit'; versionId: string; instruction: string };
const time = (s: string) => Date.parse(s);
const success = (item: Selection) => item.status === 'succeeded' && !!item.versionId;

function useCredits() {
  const t = useText();
  return (n: number) => n + ' ' + (n === 1 ? t('credit', 'crédit') : t('credits', 'crédits'));
}

function DownloadView({ file }: { file: Download }) {
  const t = useText();
  const active = useRef(false);
  const [unavailable, blocked] = useState(!app.getHostCapabilities()?.downloadFile);
  const [busy, wait] = useState(false);
  const download = async () => {
    if (active.current || unavailable) return;
    active.current = true;
    wait(true);
    try {
      const answer = await app.downloadFile(
        {
          contents: [
            {
              type: 'resource',
              resource: {
                uri: 'file:///' + file.filename,
                mimeType: file.mimeType,
                blob: file.url.slice(file.url.indexOf(',') + 1),
              },
            },
          ],
        },
        { timeout: 60_000 },
      );
      if (answer.isError) blocked(true);
    } catch {
      blocked(true);
    } finally {
      active.current = false;
      wait(false);
    }
  };
  return (
    <section className="exported stack">
      <img alt={t('Exported thumbnail', 'Miniature exportée')} src={file.url} />
      <div className="tools">
        <small role="status">
          {file.width} × {file.height} · {file.mimeType === 'image/jpeg' ? 'JPEG' : 'PNG'} ·{' '}
          {Math.ceil(file.bytes / 1024)} {t('KB', 'Ko')}
        </small>
        {!unavailable && (
          <button className="primary" onClick={() => void download()} disabled={busy}>
            <DownloadIcon />
            {t('Download', 'Télécharger')}
          </button>
        )}
      </div>
      {unavailable && (
        <small>
          {t(
            'Save the image above, or request the file in chat.',
            'Enregistrez l’image ci-dessus ou demandez le fichier dans la conversation.',
          )}
        </small>
      )}
    </section>
  );
}

function Problem({ error }: { error: ErrorState }) {
  const t = useText();
  const reason: Record<string, string> = {
    EXPORT_TOO_LARGE: t(
      'Ask for a YouTube-sized JPEG export in chat.',
      'Demandez un export JPEG au format YouTube dans la conversation.',
    ),
    INSUFFICIENT_CREDITS: t(
      'Insufficient credits for this quote.',
      'Le solde est insuffisant pour ce devis.',
    ),
    QUOTE_EXPIRED: t(
      'This quote expired. Request a new quote in chat.',
      'Ce devis a expiré. Demandez un nouveau devis dans la conversation.',
    ),
    BRIEF_CHANGED: t(
      'The brief changed. Request a new quote.',
      'La consigne a changé. Demandez un nouveau devis.',
    ),
    GENERATION_PAUSED: t(
      'Studio generation is paused. Check back later.',
      'Les générations sont en pause. Réessayez plus tard.',
    ),
    QUEUE_UNAVAILABLE: t('Studio is busy. Check back later.', 'Studio est occupé. Réessayez plus tard.'),
    QUOTE_CHANGED: t(
      'The cost changed. Request a new quote.',
      'Le coût a changé. Demandez un nouveau devis.',
    ),
  };
  if (Object.hasOwn(reason, error.code))
    return (
      <div role="alert">
        <Notices items={[reason[error.code]]} />
      </div>
    );
  if (error.task === 'confirm' && ['UNAVAILABLE', 'OUTCOME_UNKNOWN'].includes(error.code))
    return (
      <div role="alert">
        <Notices
          items={[
            t(
              'Confirmation could not be verified. Check the status before trying again.',
              'Confirmation incertaine. Vérifiez le statut avant tout nouvel essai.',
            ),
          ]}
        />
      </div>
    );
  return <Failure code={error.code} />;
}

function Quote({
  value,
  canCall,
  busy,
  blocked,
  onSubmit,
}: {
  value: Operation;
  canCall: boolean;
  busy: boolean;
  blocked: boolean;
  onSubmit: () => void;
}) {
  const t = useText();
  const credits = useCredits();
  const { language } = useContext(Host);
  const expiry = time(value.expiresAt);
  const [timedOut, expire] = useState(Date.now() >= expiry);
  const expired = timedOut || value.status === 'expired';
  useEffect(() => {
    const timer = setTimeout(() => expire(true), Math.max(0, expiry - Date.now()));
    return () => clearTimeout(timer);
  }, [expiry]);
  const enough = value.availableCredits >= value.quotedCredits;
  const edit = value.action === 'edit';
  return (
    <>
      <div className="quoteDetails stack">
        <div className="tools">
          <h2>
            {edit
              ? t('Edit one thumbnail', 'Retoucher une miniature')
              : value.count === 1
                ? t('1 thumbnail', '1 miniature')
                : value.count + t(' thumbnails', ' miniatures')}
          </h2>
          {value.quality && (
            <small>
              {value.quality === 'high'
                ? t('High quality', 'Haute qualité')
                : t('Standard quality', 'Qualité standard')}
            </small>
          )}
        </div>
        {(value.instruction || value.direction) && <p dir="auto">{value.instruction || value.direction}</p>}
        <dl>
          <div>
            <dt>{t('Available balance', 'Solde disponible')}</dt>
            <dd>{credits(value.availableCredits)}</dd>
          </div>
          <div>
            <dt>{t('Total cost', 'Coût total')}</dt>
            <dd>{credits(value.quotedCredits)}</dd>
          </div>
          {enough && (
            <div>
              <dt>{t('Balance after success', 'Solde en cas de réussite')}</dt>
              <dd>{credits(value.availableCredits - value.quotedCredits)}</dd>
            </div>
          )}
        </dl>
      </div>
      <Notices items={value.warnings} />
      {expired ? (
        <Notices
          items={[
            t(
              'This quote expired. Request a new quote in chat.',
              'Ce devis a expiré. Demandez un nouveau devis dans la conversation.',
            ),
          ]}
        />
      ) : !enough ? (
        <Notices
          items={[
            t('Insufficient balance. You need ', 'Solde insuffisant. Il manque ') +
              credits(value.quotedCredits - value.availableCredits) +
              '.',
          ]}
        />
      ) : (
        <div className="tools decision">
          <small className="row">
            <Clock3 />
            {t('Valid until ', 'Valable jusqu’à ')}
            {new Date(expiry).toLocaleTimeString(language, {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            })}
          </small>
          {canCall && !blocked && (
            <button className="primary" disabled={busy} onClick={onSubmit}>
              {edit ? <PencilLine /> : <Sparkles />}
              {edit ? t('Confirm edit', 'Confirmer la retouche') : t('Generate', 'Générer')} ·{' '}
              {credits(value.quotedCredits)}
            </button>
          )}
        </div>
      )}
    </>
  );
}

function Studio({ initial }: { initial: Frame }) {
  const t = useText();
  const credits = useCredits();
  const { language } = useContext(Host);
  const canCall = !!app.getHostCapabilities()?.serverTools;
  const [frame, setFrame] = useState(initial);
  const { value: v, previews } = frame;
  const [original, remember] = useState<Frame>();
  const [picked, pick] = useState<Selection['label']>();
  const chosen = v.items.find((item) => item.label === picked && success(item)) ?? v.items.find(success);
  const [enlarged, enlarge] = useState(false);
  const [editing, edit] = useState(false);
  const [instruction, write] = useState('');
  const [file, setFile] = useState<Download>();
  const [busy, setBusy] = useState<Task>();
  const [problem, setProblem] = useState<ErrorState>();
  const [locked, lock] = useState(false);
  const [polls, setPolls] = useState(0);
  const [paused, pause] = useState(document.hidden);
  const inFlight = useRef<AbortController | null>(null);
  const key = useIntent();
  const heading = useRef<HTMLHeadingElement>(null);
  const editor = useRef<HTMLTextAreaElement>(null);
  const focusHeading = () => requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }));
  const quoted = v.status === 'quoted' || v.status === 'expired';
  const running = v.status === 'running';
  const pollable = running && !v.items.some((i) => i.status === 'outcome_unknown') && polls < 20 && !paused;
  const select = (label: Selection['label']) => {
    pick(label);
    edit(false);
    write('');
    setFile(undefined);
    setProblem(undefined);
  };
  useEffect(() => {
    const changed = () => pause(document.hidden);
    document.addEventListener('visibilitychange', changed);
    return () => {
      document.removeEventListener('visibilitychange', changed);
      inFlight.current?.abort();
    };
  }, []);
  useEffect(() => {
    if (editing) editor.current?.focus();
  }, [editing]);

  // Only an explicit click on a current quote can reserve credits. A lost
  // response locks the button until a read of this exact operation succeeds.
  const act = useCallback(
    async (action: Action) => {
      if (!canCall || inFlight.current || document.hidden) return;
      const { task } = action;
      const locale = language;
      let call;
      switch (action.task) {
        case 'confirm':
          if (
            v.status !== 'quoted' ||
            locked ||
            time(v.expiresAt) <= Date.now() ||
            v.availableCredits < v.quotedCredits
          )
            return;
          call = {
            name: v.action === 'edit' ? 'edit_thumbnail' : 'generate_thumbnails',
            arguments: {
              operationId: v.operationId,
              expectedCredits: v.quotedCredits,
              confirmed: true,
              locale,
            },
          };
          lock(true);
          break;
        case 'refresh':
          call = { name: 'get_generation_status', arguments: { operationId: v.operationId, locale } };
          break;
        case 'edit': {
          if (!action.instruction || !v.items.some((i) => success(i) && i.versionId === action.versionId))
            return;
          const params = {
            action: 'edit',
            projectId: v.projectId,
            versionId: action.versionId,
            instruction: action.instruction,
          };
          call = {
            name: 'quote_generation',
            arguments: { ...params, requestKey: key(JSON.stringify(params)), locale },
          };
          break;
        }
        case 'export':
          if (!v.items.some((i) => success(i) && i.versionId === action.versionId)) return;
          call = {
            name: 'export_thumbnail',
            arguments: { versionId: action.versionId, size: 'youtube', format: 'jpeg', locale },
          };
          break;
      }
      const controller = new AbortController();
      inFlight.current = controller;
      setBusy(task);
      setProblem(undefined);
      try {
        const answer = await app.callServerTool(call, { signal: controller.signal, timeout: 60_000 });
        if (controller.signal.aborted) return;
        if (answer.isError) {
          setProblem({ task, code: errorCode(answer) });
          return;
        }
        if (action.task === 'export') {
          const data = readExport(answer.structuredContent, answer._meta);
          if (!data || data.versionId !== action.versionId) throw new Error();
          setFile(data);
          return;
        }
        const next = readFrame(answer.structuredContent, answer._meta);
        if (!next || next.value.projectId !== v.projectId) throw new Error();
        const op = next.value;
        if (action.task === 'edit') {
          if (
            op.action !== 'edit' ||
            op.operationId === v.operationId ||
            op.versionId !== action.versionId ||
            op.instruction !== action.instruction
          )
            throw new Error();
          remember(frame);
          pick(v.items.find((i) => i.versionId === action.versionId)?.label);
          edit(false);
          setFile(undefined);
          setPolls(0);
          focusHeading();
        } else if (
          op.operationId !== v.operationId ||
          op.action !== v.action ||
          op.quotedCredits !== v.quotedCredits ||
          (v.status !== 'quoted' && op.status === 'quoted') ||
          (task === 'confirm' && op.status === 'quoted')
        ) {
          throw new Error();
        }
        if (task === 'confirm') {
          remember(undefined);
          pick(undefined);
          enlarge(false);
          write('');
          focusHeading();
        }
        lock(false);
        setFrame(next);
      } catch {
        if (!controller.signal.aborted) setProblem({ task, code: 'UNAVAILABLE' });
      } finally {
        inFlight.current = null;
        if (!controller.signal.aborted) setBusy(undefined);
      }
    },
    [canCall, frame, key, language, locked, v],
  );

  // The host can render this card multiple times. Only read status while
  // visible, with a bounded polling budget and no automatic write retries.
  const run = useRef(act);
  useEffect(() => {
    run.current = act;
  }, [act]);
  useEffect(() => {
    if (!canCall || !pollable || busy || problem) return;
    const timer = setTimeout(
      () => {
        setPolls((n) => n + 1);
        void run.current({ task: 'refresh' });
      },
      Math.max(v.retryAfterSeconds ?? 0, Math.min(15, 3 + polls)) * 1000,
    );
    return () => clearTimeout(timer);
  }, [canCall, pollable, busy, problem, polls, v]);
  const hint = {
    quoted: t('Quote', 'Devis'),
    expired: t('Expired quote', 'Devis expiré'),
    running: t('In progress', 'En cours'),
    partial: t('Partly complete', 'Résultat partiel'),
    failed: t('Generation failed', 'Échec de la génération'),
    succeeded: t('Ready', 'Terminé'),
  }[v.status];
  const retry = locked || running || v.items.some((item) => item.status === 'outcome_unknown');
  const final = !quoted && !running;
  const activeFile = chosen?.versionId === file?.versionId ? file : undefined;
  return (
    <section className="studio stack">
      <div className="tools">
        <div className="row eyebrow">
          <Sparkles /> Thumbnail Studio
        </div>
        <span className="row muted">
          <LockKeyhole />
          {t('Private', 'Privé')}
        </span>
      </div>
      <h1 tabIndex={-1} ref={heading} dir="auto">
        {v.title.trim() || t('Untitled thumbnail', 'Miniature sans titre')}
      </h1>
      <div className="row state" role="status">
        <span className={'row phase ' + v.status}>
          {v.status === 'succeeded' && <Check />}
          {hint}
        </span>
        {!quoted && (
          <small>
            {v.items.filter(success).length} / {v.count}{' '}
            {t('ready', v.count === 1 ? 'disponible' : 'disponibles')}
          </small>
        )}
        {busy && busy !== 'refresh' && <small>{t('Working…', 'En cours…')}</small>}
      </div>
      {quoted && original && picked && original.previews[picked] && (
        <div className="row editSource">
          <img alt={t('Original image ', 'Image d’origine ') + picked} src={original.previews[picked]} />
          <small>{t('Edit variant ', 'Retoucher la version ') + picked}</small>
        </div>
      )}
      {quoted ? (
        <Quote
          key={v.operationId}
          value={v}
          canCall={canCall}
          busy={!!busy}
          blocked={locked}
          onSubmit={() => void act({ task: 'confirm' })}
        />
      ) : (
        <>
          <div className={'tiles n' + v.count}>
            {v.items.map((item) => {
              const url = success(item) ? previews[item.label] : undefined;

              const phase =
                item.status === 'failed'
                  ? t('Failed', 'Échec')
                  : item.status === 'outcome_unknown'
                    ? t('Check status', 'Statut à vérifier')
                    : success(item)
                      ? t('Preview unavailable', 'Aperçu indisponible')
                      : item.status === 'queued'
                        ? t('Queued', 'En attente')
                        : t('In progress', 'En cours');
              return (
                <button
                  key={item.label}
                  className="option"
                  aria-pressed={chosen?.label === item.label}
                  disabled={!success(item) || !!busy}
                  onClick={() => {
                    if (chosen?.label !== item.label) select(item.label);
                  }}
                >
                  <span className="canvas">
                    {success(item) && <span className="sr">{t('Select ', 'Choisir ')}</span>}
                    {url ? (
                      <img alt="" src={url} />
                    ) : (
                      <span className="placeholder">
                        <ImageIcon />
                        {phase}
                      </span>
                    )}
                  </span>
                  <span className="tools">
                    <span className="letter">{item.label}</span>
                    <small>{credits(item.capturedCredits)}</small>
                    {chosen?.label === item.label && <Check />}
                  </span>
                </button>
              );
            })}
          </div>
          {chosen && previews[chosen.label] && v.count > 1 && !activeFile && (
            <>
              <button className="zoom" aria-expanded={enlarged} onClick={() => enlarge(!enlarged)}>
                {enlarged ? <ZoomOut /> : <ZoomIn />}
                {enlarged ? t('Close preview', 'Fermer l’aperçu') : t('Enlarge ', 'Agrandir ') + chosen.label}
              </button>
              {enlarged && (
                <img
                  className="enlarged"
                  alt={t('Preview ', 'Aperçu ') + chosen.label}
                  src={previews[chosen.label]}
                />
              )}
            </>
          )}
          <div className="ledger">
            <div>
              <small>{t('Charged', 'Débit réel')}</small>
              <strong>{credits(v.capturedCredits)}</strong>
            </div>
            {v.reservedCredits > 0 && (
              <div>
                <small>{t('Reserved', 'Réservés')}</small>
                <strong>{credits(v.reservedCredits)}</strong>
              </div>
            )}
            {v.releasedCredits > 0 && (
              <div>
                <small>{t('Released', 'Libérés')}</small>
                <strong>{credits(v.releasedCredits)}</strong>
              </div>
            )}
            <div>
              <small>{t('Available', 'Disponibles')}</small>
              <strong>{credits(v.availableCredits)}</strong>
            </div>
          </div>
        </>
      )}
      {!quoted && <Notices items={v.warnings} />}
      {problem && <Problem error={problem} />}
      {canCall && retry && (
        <div className="row">
          <button disabled={!!busy} onClick={() => void act({ task: 'refresh' })}>
            <RefreshCw />
            {t('Check status', 'Vérifier le statut')}
          </button>
          {pollable && !problem && <small>{t('Updates automatically', 'Actualisation automatique')}</small>}
        </div>
      )}
      {!canCall && (
        <p>
          {t('Continue in chat with this reference', 'Continuez dans la conversation avec cette référence')}
          <br />
          <code>{v.operationId}</code>
        </p>
      )}
      {original && quoted && !locked && (
        <button
          className="link"
          disabled={!!busy}
          onClick={() => {
            setFrame(original);
            remember(undefined);
            setProblem(undefined);
            focusHeading();
          }}
        >
          <ArrowLeft />
          {t('Back to results', 'Retour aux résultats')}
        </button>
      )}
      {final && chosen?.versionId && canCall && (
        <>
          {editing ? (
            <div className="editor stack">
              <label>
                {t('Edit ', 'Retoucher ') + chosen.label}
                <textarea
                  ref={editor}
                  value={instruction}
                  disabled={!!busy}
                  maxLength={3000}
                  rows={3}
                  placeholder={t('Describe the change', 'Décrivez la modification')}
                  onChange={(event) => write(event.target.value)}
                />
              </label>
              <div className="row">
                <button
                  className="primary"
                  disabled={!!busy || !instruction.trim()}
                  onClick={() =>
                    void act({ task: 'edit', versionId: chosen.versionId!, instruction: instruction.trim() })
                  }
                >
                  {t('Get edit quote', 'Obtenir le devis')}
                </button>
                <button
                  disabled={!!busy}
                  onClick={() => {
                    edit(false);
                    setProblem(undefined);
                  }}
                >
                  {t('Cancel', 'Annuler')}
                </button>
              </div>
            </div>
          ) : (
            <div className="row actions">
              <button
                disabled={!!busy}
                onClick={() => {
                  edit(true);
                  setProblem(undefined);
                }}
              >
                <PencilLine />
                {t('Edit ', 'Retoucher ') + chosen.label}
              </button>
              {!activeFile && (
                <button
                  className="primary"
                  disabled={!!busy}
                  onClick={() => void act({ task: 'export', versionId: chosen.versionId! })}
                >
                  <DownloadIcon />
                  {t('Export ', 'Exporter ') + chosen.label + ' · JPEG'}
                </button>
              )}
            </div>
          )}
          {!editing && activeFile && <DownloadView key={activeFile.versionId} file={activeFile} />}
        </>
      )}
      <Open href={v.projectUrl}>{t('Open project in Studio', 'Ouvrir le projet dans Studio')}</Open>
    </section>
  );
}

export function Generation({ result }: { result: unknown }) {
  const { meta, input } = useContext(Host);
  const t = useText();
  const composition = readComposition(result, meta);
  if (composition) return <Composed data={composition} key={composition.outputs[0].versionId} />;
  const frame = readFrame(result, meta);
  if (
    frame &&
    (!input.action || input.action === frame.value.action) &&
    (!input.count || input.count === frame.value.count) &&
    (input.expectedCredits === undefined || input.expectedCredits === frame.value.quotedCredits) &&
    (!input.operationId || input.operationId === frame.value.operationId) &&
    (!input.projectId || input.projectId === frame.value.projectId) &&
    (!input.versionId || input.versionId === frame.value.versionId)
  )
    return <Studio initial={frame} />;
  const file = readExport(result, meta);
  if (file && (!input.versionId || input.versionId === file.versionId))
    return (
      <section className="stack">
        <h1>{t('Thumbnail export', 'Export de la miniature')}</h1>
        <DownloadView file={file} />
      </section>
    );
  return <Failure code="UNAVAILABLE" />;
}

function Composed({ data }: { data: NonNullable<ReturnType<typeof readComposition>> }) {
  const t = useText();
  const { language } = useContext(Host);
  const [selected, select] = useState(0);
  const [phone, setPhone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [file, setFile] = useState<Download>();
  const [failure, setFailure] = useState(false);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  const versionId = data.outputs[selected].versionId;
  async function download() {
    if (controller.current) return;
    const task = new AbortController();
    controller.current = task;
    setBusy(true);
    setFailure(false);
    try {
      const answer = await app.callServerTool({
        name: 'export_thumbnail',
        arguments: { versionId, format: 'jpeg', size: 'youtube', locale: language },
      }, { signal: task.signal, timeout: 35_000 });
      const value = !answer.isError && readExport(answer.structuredContent, answer._meta);
      if (!value || value.versionId !== versionId) throw new Error('Export unavailable');
      if (!task.signal.aborted) setFile(value);
    } catch { if (!task.signal.aborted) setFailure(true); }
    finally { controller.current = null; if (!task.signal.aborted) setBusy(false); }
  }
  return <section className="studio stack">
    <div className="eyebrow">{t('Studio · No credits used', 'Studio · Aucun crédit débité')}</div>
    <h1>{t('Your composition', 'Votre montage')}</h1>
    {data.previews.length > 0 ? <>
      <div className={'design-preview' + (phone ? ' phone' : '')}>
        <img src={data.previews[selected]} alt={t('Composition ', 'Montage ') + 'ABC'[selected]} />
        {phone && <span aria-label={t('Example duration', 'Durée simulée')}>12:34</span>}
      </div>
      <button type="button" aria-pressed={phone} onClick={() => setPhone(!phone)}>
        {t('Phone preview', 'Aperçu mobile')}
      </button>
    </> : <p>{t('Preview unavailable. Use the export below.', 'Aperçu indisponible. Utilisez l’export ci-dessous.')}</p>}
    {data.outputs.length > 1 && <div className="design-choices">
      {data.outputs.map((v, index) => <button key={v.versionId} type="button" disabled={busy}
        aria-pressed={selected === index} onClick={() => {select(index); setFile(undefined); setFailure(false);}}>
        {data.previews[index] && <img src={data.previews[index]} alt="" />} {'ABC'[index]}
      </button>)}
    </div>}
    {file ? <DownloadView file={file} /> :
      <button type="button" disabled={busy} onClick={download}>{t('Export JPEG', 'Exporter en JPEG')} · {'ABC'[selected]}</button>}
    {failure && <p role="alert">{t('Try exporting in Studio.', 'Essayez l’export dans Studio.')}</p>}
    <Open href={data.projectUrl}>{t('Open project in Studio', 'Ouvrir le projet dans Studio')}</Open>
  </section>;
}
