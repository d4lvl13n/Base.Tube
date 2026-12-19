import { useContext, useRef, useState, useEffect } from 'react';
import { Check, LockKeyhole, ImagePlus, FileText, FlaskConical } from 'lucide-react';
import { project, type Project, type HostFile } from './contracts';
import { app, errorCode, Failure, Host, Notices, Open, useText } from './host';

export function Saved({ value }: { value: Project }) {
  const t = useText();
  const copy = {
    image: [ImagePlus, t('Original image and brief', 'Image d’origine et consigne')],
    brief: [FileText, t('Text brief only', 'Consigne seule')],
    experiment: [FlaskConical, t('Channel experiment and source title', 'Test de chaîne et titre source')],
  } as const;
  const [Icon, detail] = copy[value.source];
  return (
    <section className="saved">
      <div role="status" className="success">
        <Check />
        {value.status === 'created'
          ? t('Private project saved', 'Projet privé enregistré')
          : t('Already saved · original project', 'Déjà enregistré · projet d’origine')}
      </div>
      <h1 dir="auto">{value.title}</h1>
      <div className="record">
        <Icon />
        {detail}
      </div>
      <div className="record">
        <LockKeyhole />
        {t('Private · 0 credits used · no generation', 'Privé · 0 crédit utilisé · aucune génération')}
      </div>
      <Notices items={value.warnings} />
      <Open href={value.projectUrl} primary>
        {t('Open my project', 'Ouvrir mon projet')}
      </Open>
    </section>
  );
}

type Source =
  | { source: 'brief' }
  | { source: 'image'; image: HostFile; variantRef: string }
  | { source: 'experiment'; auditRef: string; testRef: string };

type Props = {
  source: Source;
  title: string;
  direction: string;
  variant?: string;
  onClose: () => void;
  onTextOnly?: () => void;
  onSaved: (project: Project) => void;
};

// The key stays in the mounted card only. Retrying a failed or lost response
// reuses the same key. A change to the approved brief is a separate intent.
export function useIntent() {
  const last = useRef<{ fingerprint: string; key: string } | null>(null);
  return (fingerprint: string) => {
    if (last.current?.fingerprint !== fingerprint) {
      const bytes = crypto.getRandomValues(new Uint8Array(16));
      last.current = { fingerprint, key: Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('') };
    }
    return last.current.key;
  };
}

export function Editor({
  source,
  title,
  direction,
  variant,
  onClose,
  onSaved,
  onTextOnly,
  requestKey,
  setBusy,
}: Props & { requestKey: ReturnType<typeof useIntent>; setBusy: (busy: boolean) => void }) {
  const t = useText();
  const { language } = useContext(Host);
  const [name, setName] = useState(title);
  const [brief, setBrief] = useState(direction);
  const [lang, setLang] = useState('');
  const [failure, setFailure] = useState('');
  const [pending, setPending] = useState(false);
  const [changed, setChanged] = useState(false);
  const needsFile = ['FILE_EXPIRED', 'VARIANT_MISMATCH', 'UNSUPPORTED_FILE'].includes(failure);
  const working = useRef(false);
  const editor = useRef<HTMLHeadingElement>(null);
  const mounted = useRef(true);
  const experiment = source.source === 'experiment';
  const canCall = !!app.getHostCapabilities()?.serverTools;
  useEffect(() => {
    editor.current?.focus({ preventScroll: true });
    editor.current?.scrollIntoView({ block: 'nearest' });
    return () => {
      mounted.current = false;
    };
  }, []);
  const submit = async () => {
    if (working.current || needsFile || !canCall || !brief.trim() || !name.trim()) return;
    if (lang.trim()) {
      try {
        Intl.getCanonicalLocales(lang.trim());
      } catch {
        setFailure('INVALID_INPUT');
        return;
      }
    }
    working.current = true;
    setBusy(true);
    setPending(true);
    setFailure('');
    const contentLanguage = lang.trim();
    const key = requestKey(
      JSON.stringify([
        source.source,
        experiment ? [source.auditRef, source.testRef] : source.source === 'image' ? source.variantRef : null,
        name,
        brief,
        contentLanguage,
      ]),
    );
    const args = {
      ...source,
      ...(experiment ? {} : { title: name, direction: brief }),
      ...(contentLanguage ? { contentLanguage } : {}),
      locale: language,
      requestKey: key,
    };
    try {
      const result = await app.callServerTool(
        { name: 'create_studio_project', arguments: args },
        { timeout: 60000 },
      );
      if (!mounted.current) return;
      if (result.isError) {
        setFailure(errorCode(result));
        return;
      }
      const saved = project.safeParse(result.structuredContent);
      if (!saved.success || saved.data.source !== source.source) {
        setFailure('OUTCOME_UNKNOWN');
        return;
      }
      onSaved(saved.data);
    } catch {
      if (mounted.current) setFailure('OUTCOME_UNKNOWN');
    } finally {
      working.current = false;
      if (mounted.current) {
        setBusy(false);
        setPending(false);
      }
    }
  };
  return (
    <section className="editor stack">
      <h2 tabIndex={-1} ref={editor}>
        {t('Review private project', 'Vérifier le projet privé')}
        {variant ? ' · ' + variant : ''}
      </h2>
      <p>
        {source.source === 'image'
          ? t(
              'Save your full original image with this brief.',
              'Enregistrez votre image entière avec cette consigne.',
            )
          : experiment
            ? t(
                'Save this test with its source title. Confirm the video format in Studio.',
                'Enregistrez ce test avec son titre source. Vérifiez le format dans le Studio.',
              )
            : t(
                'Save the text only. No image will be imported.',
                'Enregistrez le texte seul. Aucune image ne sera importée.',
              )}
      </p>
      <fieldset disabled={pending} className="stack">
        <label>
          {t('Video title', 'Titre de la vidéo')}
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={500}
            required
            readOnly={experiment}
            dir="auto"
          />
        </label>
        <label>
          {t('Thumbnail direction', 'Consigne pour la miniature')}
          <textarea
            value={brief}
            onChange={(e) => {
              setBrief(e.target.value);
              setChanged(true);
            }}
            maxLength={3000}
            rows={4}
            required
            readOnly={experiment}
            dir="auto"
          />
        </label>
        {brief && !changed && (
          <small>
            {t('AI suggestion · review before saving', 'Suggestion IA · à vérifier avant enregistrement')}
          </small>
        )}
        <label>
          {t('Thumbnail text language · optional', 'Langue du texte sur l’image · facultatif')}
          <input
            value={lang}
            onChange={(e) => setLang(e.target.value)}
            minLength={2}
            maxLength={35}
            spellCheck={false}
            placeholder={t('e.g. en, fr, pt-BR', 'ex. fr, en, pt-BR')}
          />
        </label>
        <small>
          {t(
            'Check your connected Base.Tube account. No generation, no publishing, 0 credits.',
            'Vérifiez votre compte Base.Tube connecté. Aucune génération ni publication, 0 crédit.',
          )}
        </small>
        {failure && <Failure code={failure} />}
        {!canCall && (
          <p role="status">
            {t(
              'Ask in chat to save this selection and brief in a private Studio project.',
              'Dans la conversation, demandez à enregistrer ce choix et cette consigne dans un projet Studio privé.',
            )}
          </p>
        )}
        <div className="row">
          {needsFile && onTextOnly && (
            <button
              type="button"
              onClick={() => {
                setFailure('');
                onTextOnly();
              }}
            >
              {t('Review a text-only brief instead', 'Vérifier une consigne sans image')}
            </button>
          )}
          {canCall && !needsFile && (
            <button
              className="primary"
              type="button"
              onClick={submit}
              disabled={!name.trim() || !brief.trim()}
            >
              <LockKeyhole />
              {pending
                ? t('Saving…', 'Enregistrement…')
                : t('Create private project', 'Créer le projet privé')}
            </button>
          )}
          <button type="button" onClick={onClose}>
            {t('Cancel', 'Annuler')}
          </button>
        </div>
      </fieldset>
    </section>
  );
}
