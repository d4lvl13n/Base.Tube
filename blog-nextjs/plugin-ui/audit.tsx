import { useCallback, useContext, useEffect, useRef, useState } from 'react';
import { ArrowRight, RefreshCw } from 'lucide-react';
import { audit, type Audit, type Project } from './contracts';
import { app, errorCode, Failure, Host, Notices, Open, useText } from './host';
import { Editor, Saved, useIntent } from './project';

const active = (value: Audit) => value.status === 'running' || value.status === 'queued';

function useAudit(initial: Audit) {
  const [value, setValue] = useState(initial);
  const [failure, setFailure] = useState('');
  const [loading, setLoading] = useState(false);
  const [reads, setReads] = useState(0);
  const [paused, pause] = useState(document.hidden);
  const { language } = useContext(Host);
  const inFlight = useRef<AbortController | null>(null);
  const canCall = !!app.getHostCapabilities()?.serverTools;
  useEffect(() => {
    const stop = () => {
      if (document.hidden) pause(true);
    };
    document.addEventListener('visibilitychange', stop);
    return () => {
      document.removeEventListener('visibilitychange', stop);
      inFlight.current?.abort();
    };
  }, []);
  const refresh = useCallback(
    async (automatic: boolean) => {
      if (!canCall || inFlight.current || document.hidden) return;
      const controller = new AbortController();
      inFlight.current = controller;
      setLoading(true);
      if (automatic) setReads((n) => n + 1);
      setFailure('');
      try {
        const result = await app.callServerTool(
          { name: 'get_audit_report', arguments: { auditRef: initial.auditRef, locale: language } },
          { timeout: 20_000, signal: controller.signal },
        );
        if (controller.signal.aborted) return;
        if (result.isError) {
          setFailure(errorCode(result));
          pause(true);
          return;
        }
        const next = audit.safeParse(result.structuredContent);
        if (
          !next.success ||
          next.data.auditRef !== initial.auditRef ||
          (next.data.status === 'completed' && !next.data.report)
        ) {
          setFailure('UNAVAILABLE');
          pause(true);
          return;
        }
        setValue(next.data);
      } catch {
        if (!controller.signal.aborted) {
          setFailure('UNAVAILABLE');
          pause(true);
        }
      } finally {
        inFlight.current = null;
        if (!controller.signal.aborted) setLoading(false);
      }
    },
    [canCall, initial.auditRef, language],
  );
  useEffect(() => {
    if (!canCall || loading || paused || failure || reads >= 10 || !active(value)) return;
    const delay = Math.max(value.retryAfterSeconds ?? 0, Math.min(60, 15 * 2 ** reads));
    const timer = setTimeout(() => void refresh(true), delay * 1000);
    return () => clearTimeout(timer);
  }, [canCall, loading, paused, failure, reads, refresh, value]);
  return { value, canCall, loading, failure, refresh, manualOnly: paused || reads >= 10 };
}

export function ChannelAudit({ data }: { data: Audit }) {
  const t = useText();
  const { input, meta } = useContext(Host);
  const { value, canCall, loading, failure, refresh, manualOnly } = useAudit(data);
  const [picked, pick] = useState('');
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState<Project>();
  const requestKey = useIntent();
  const lastButton = useRef<HTMLButtonElement | null>(null);
  const report = value.report;
  const channel =
    report?.channelName ??
    (typeof meta.channel === 'string'
      ? meta.channel
      : typeof input.channel === 'string' &&
          /^(?:@[\p{L}\p{N}\p{M}._·-]{1,63}|UC[\w-]{22})$/u.test(input.channel)
        ? input.channel
        : '');
  const status = {
    queued: t('Queued', 'En attente'),
    running: t('Analyzing public videos', 'Analyse des vidéos publiques'),
    completed: t('Complete', 'Terminé'),
    expired: t('Expired', 'Expiré'),
    failed: t('Unavailable', 'Indisponible'),
    outcome_unknown: t('Outcome uncertain', 'Résultat incertain'),
  }[value.status];
  const reasons: Record<string, string> = {
    NO_PUBLIC_DATA: t('No public videos could be inspected.', 'Aucune vidéo publique à examiner.'),
    AUDIT_BUSY: t('There is already an audit in progress.', 'Un audit est déjà en cours.'),
    AUDIT_DAILY_LIMIT: t('Daily audit quota reached.', 'Quota quotidien d’audits atteint.'),
    CAPACITY: t('Audit capacity reached.', 'Capacité d’audit atteinte.'),
    PROVIDER_UNAVAILABLE: t('A data provider is unavailable.', 'Une source de données est indisponible.'),
    POLICY_BLOCKED: t('Access to this source is restricted.', 'L’accès à cette source est restreint.'),
    RESULT_NOT_SAVED: t('The report could not be saved.', 'Le rapport n’a pas pu être enregistré.'),
    CANCELLED: t('Audit cancelled.', 'Audit annulé.'),
    OUTCOME_UNKNOWN: t(
      'Check the existing audit in Base.Tube before restarting.',
      'Vérifiez cet audit dans Base.Tube avant toute relance.',
    ),
    EXPIRED: t('This audit can no longer be retrieved.', 'Cet audit ne peut plus être consulté.'),
  };
  if (saved) return <Saved value={saved} />;
  return (
    <section className="stack">
      <div>
        <h1 dir="auto">{channel || t('Channel audit', 'Audit de chaîne')}</h1>
        <div className="row meta" role="status">
          {t('Public data', 'Données publiques')} · {loading ? t('Refreshing…', 'Actualisation…') : status}
        </div>
      </div>
      {!report && (
        <>
          {value.failureCode && (
            <Notices
              items={[Object.hasOwn(reasons, value.failureCode) ? reasons[value.failureCode] : status]}
            />
          )}
          <code>{value.auditRef}</code>
          {failure && <Failure code={failure} />}
          {(active(value) || value.status === 'completed' || value.status === 'outcome_unknown') &&
            (canCall ? (
              <div className="row">
                <button disabled={loading} onClick={() => void refresh(false)}>
                  <RefreshCw />
                  {value.status === 'completed'
                    ? t('View report', 'Voir le rapport')
                    : t('Refresh', 'Actualiser')}
                </button>
                {active(value) && !loading && (
                  <small>
                    {manualOnly
                      ? t('Manual refresh', 'Actualisation manuelle')
                      : t('Checks automatically while visible', 'Suivi automatique à l’écran')}
                  </small>
                )}
              </div>
            ) : (
              <p>
                {t(
                  'Ask in chat for the report using this reference.',
                  'Demandez ce rapport dans la conversation avec cette référence.',
                )}
              </p>
            ))}
        </>
      )}
      {report && (
        <>
          <div className="counts">
            <p>
              <b>{report.videosConsidered}</b> {t('Videos considered', 'Vidéos retenues')}
            </p>
            <p>
              <b>{report.imagesInspected}</b> {t('Images inspected', 'Images examinées')}
            </p>
          </div>
          <p>{report.headline}</p>
          <Notices items={report.limitations} />
          {!report.tests.length && (
            <p>
              {t(
                'Not enough evidence for a specific test.',
                'Les observations ne suffisent pas à proposer un test précis.',
              )}
            </p>
          )}
          {[...report.tests]
            .sort((a, b) => a.priority - b.priority)
            .map((test, i) => (
              <article className="test stack" key={test.testRef}>
                <div>
                  <small>
                    {t('Suggested test', 'Test proposé')} {i + 1}
                  </small>
                  <h2 dir="auto">{test.videoTitle}</h2>
                </div>
                {test.observations.map((observation, index) => (
                  <p key={index}>{observation}</p>
                ))}
                <p>
                  <b>{t('Hypothesis', 'Hypothèse')}</b> · {test.hypothesis}
                </p>
                <p>
                  <b>{t('Change', 'Modification')}</b> · {test.direction}
                </p>
                <p>
                  <b>{t('Method', 'Méthode')}</b> · {test.method}
                </p>
                <Open href={test.videoUrl}>{t('Source on YouTube', 'Source sur YouTube')}</Open>
                {picked === test.testRef ? (
                  <Editor
                    source={{ source: 'experiment', auditRef: value.auditRef, testRef: test.testRef }}
                    title={test.videoTitle}
                    direction={test.direction}
                    onSaved={setSaved}
                    onClose={() => {
                      pick('');
                      requestAnimationFrame(() => lastButton.current?.focus());
                    }}
                    requestKey={requestKey}
                    setBusy={setBusy}
                  />
                ) : (
                  <button
                    disabled={busy}
                    onClick={() => pick(test.testRef)}
                    ref={(node) => {
                      if (node && test.testRef === lastButton.current?.dataset.test)
                        lastButton.current = node;
                    }}
                    onFocus={(e) => {
                      lastButton.current = e.currentTarget;
                    }}
                    data-test={test.testRef}
                  >
                    {t('Prepare this test in Studio', 'Préparer ce test dans le Studio')} <ArrowRight />
                  </button>
                )}
              </article>
            ))}
          <Open href={report.auditUrl}>{t('Full Base.Tube report', 'Rapport complet sur Base.Tube')}</Open>
        </>
      )}
    </section>
  );
}
