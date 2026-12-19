import { useState, createContext, useContext, type ReactNode } from 'react';
import { App, type McpUiHostContext } from '@modelcontextprotocol/ext-apps';
import { ArrowUpRight, CircleAlert } from 'lucide-react';
import { auditUrl, projectUrl, videoUrl } from './contracts';

export const app = new App(
  { name: 'Base.Tube Thumbnail Studio', version: '1.0.0' },
  { availableDisplayModes: ['inline', 'fullscreen'] },
  { strict: true },
);

export type Envelope = {
  input: Record<string, unknown>;
  meta: Record<string, unknown>;
  context: McpUiHostContext;
  language: 'fr' | 'en';
};
export const Host = createContext<Envelope>({ input: {}, meta: {}, context: {}, language: 'en' });
export function useText() {
  const { language } = useContext(Host);
  return (en: string, fr: string) => (language === 'fr' ? fr : en);
}

type HostExtension = {
  openExternal?: (options: { href: string; redirectUrl: false }) => Promise<void> | void;
};
export function Open({
  href,
  children,
  primary = false,
}: {
  href: string;
  children: ReactNode;
  primary?: boolean;
}) {
  const t = useText();
  const [unavailable, showUrl] = useState(false);
  if (![videoUrl, auditUrl, projectUrl].some((pattern) => pattern.test(href))) return null;
  const open = async () => {
    try {
      if (app.getHostCapabilities()?.openLinks) {
        const result = await app.openLink({ url: href });
        if (!result.isError) return;
      } else {
        const ext = (window as Window & { openai?: HostExtension }).openai;
        if (ext?.openExternal) {
          await ext.openExternal({ href, redirectUrl: false });
          return;
        }
      }
    } catch {
      /* Leave a copyable, canonical destination. */
    }
    showUrl(true);
  };
  return (
    <div>
      <button className={primary ? 'primary' : 'link'} onClick={open}>
        {children} <ArrowUpRight />
      </button>
      {unavailable && (
        <p role="status">
          {t('Copy this link into your browser', 'Copiez ce lien dans votre navigateur')}
          <br />
          <code>{href}</code>
        </p>
      )}
    </div>
  );
}

export function Notices({ items }: { items: string[] }) {
  return items.length ? (
    <div className="notice">
      <CircleAlert />
      <div>
        {items.map((s, i) => (
          <p key={i}>{s}</p>
        ))}
      </div>
    </div>
  ) : null;
}

export function Failure({ code }: { code: string }) {
  const t = useText();
  let label: string;
  switch (code) {
    case 'AUTH_REQUIRED':
    case 'INSUFFICIENT_SCOPE':
    case 'POLICY_BLOCKED':
      label = t(
        'Connect or verify your Base.Tube account in chat. Check your selection and confirm again.',
        'Reliez ou vérifiez votre compte Base.Tube dans la conversation. Vérifiez votre choix avant de confirmer à nouveau.',
      );
      break;
    case 'FILE_EXPIRED':
    case 'VARIANT_MISMATCH':
    case 'UNSUPPORTED_FILE':
      label = t(
        'Reattach the chosen original in chat and preview it again before importing.',
        'Joignez à nouveau le fichier original choisi dans la conversation et vérifiez son aperçu avant l’import.',
      );
      break;
    case 'NOT_FOUND':
    case 'EXPIRED':
      label = t(
        'This item is unavailable. Check the connected account in chat.',
        'Cet élément est indisponible. Vérifiez le compte connecté dans la conversation.',
      );
      break;
    case 'IDEMPOTENCY_CONFLICT':
    case 'OUTCOME_UNKNOWN':
      label = t(
        'Check your saved work in Base.Tube before retrying. The result is uncertain.',
        'Vérifiez votre travail dans Base.Tube avant toute reprise. Le résultat est incertain.',
      );
      break;
    case 'INVALID_INPUT':
      label = t(
        'Check your selection and the brief, then confirm again.',
        'Vérifiez le choix et la consigne avant de confirmer à nouveau.',
      );
      break;
    case 'RATE_LIMITED':
    case 'CAPACITY':
      label = t('This service is busy. Please retry later.', 'Le service est occupé. Réessayez plus tard.');
      break;
    default:
      label = t(
        'The result could not be verified. Continue in chat.',
        'Impossible de vérifier le résultat. Continuez dans la conversation.',
      );
  }
  return (
    <div role="alert">
      <Notices items={[label]} />
    </div>
  );
}

// Never display raw responses, exception messages or data from host credentials.
export function errorCode(result: {
  _meta?: Record<string, unknown>;
  content: { type: string; text?: unknown }[];
}) {
  if (typeof result._meta?.code === 'string' && /^[A-Z_]{1,48}$/.test(result._meta.code))
    return result._meta.code;
  if (result._meta?.['mcp/www_authenticate']) return 'AUTH_REQUIRED';
  for (const block of result.content) {
    if (block.type === 'text' && typeof block.text === 'string') {
      const match = block.text.match(/\b[A-Z]+(?:_[A-Z]+)+\b/);
      if (match) return match[0];
    }
  }
  return 'UNAVAILABLE';
}
