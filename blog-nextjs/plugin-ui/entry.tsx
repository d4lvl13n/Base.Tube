import { createRoot } from 'react-dom/client';
import { type McpUiHostContext } from '@modelcontextprotocol/ext-apps';
import { app, errorCode, Failure, Host, type Envelope } from './host';
import { review, audit, project } from './contracts';
import { ChannelAudit } from './audit';
import { Thumbnail } from './review';
import { Generation } from './generation';
import { Saved } from './project';

declare const CARD: 'project' | 'audit' | 'thumbnail' | 'compare' | 'generation';
const ui = createRoot(document.querySelector('main')!);
let context: McpUiHostContext = {};
let input: Record<string, unknown> = {};
let meta: Record<string, unknown> = {};
let payload: unknown;
let failure = '';
let sequence = 0;
let closed = false;

function Content({ result, locale }: { result: unknown; locale: 'fr' | 'en' }) {
  if (failure) return <Failure code={failure} />;
  if (!result) return <p role="status">{locale === 'fr' ? 'Chargement…' : 'Loading…'}</p>;
  if (CARD === 'generation') return <Generation result={result} />;
  if (CARD === 'audit') {
    const parsed = audit.safeParse(result);
    if (parsed.success && (!input.auditRef || parsed.data.auditRef === input.auditRef))
      return <ChannelAudit data={parsed.data} />;
  } else if (CARD === 'project') {
    const parsed = project.safeParse(result);
    if (parsed.success) return <Saved value={parsed.data} />;
  } else {
    const parsed = review.safeParse(result);
    if (parsed.success && !!parsed.data.variants === (CARD === 'compare'))
      return <Thumbnail data={parsed.data} />;
  }
  return <Failure code="UNAVAILABLE" />;
}

function render() {
  if (closed) return;
  const locale = meta.locale ?? input.locale ?? context.locale ?? navigator.language;
  const language = typeof locale === 'string' && /^fr(-|$)/i.test(locale) ? 'fr' : 'en';
  document.documentElement.lang = language;
  document.documentElement.dataset.theme =
    context.theme ?? (matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light');
  const envelope: Envelope = { input, meta, context, language };
  ui.render(
    <Host.Provider value={envelope}>
      <Content key={sequence} result={payload} locale={language} />
    </Host.Provider>,
  );
}

// Register all notifications before the initialize handshake. The only copy of
// the host file reference is kept in this component's ephemeral input object.
app.ontoolinput = (event) => {
  input = event.arguments ?? {};
  meta = {};
  payload = undefined;
  failure = '';
  sequence++;
  render();
};
app.ontoolresult = (result) => {
  if (result.isError) failure = errorCode(result);
  else {
    payload = result.structuredContent;
    meta = result._meta ?? {};
    failure = payload ? '' : 'UNAVAILABLE';
  }
  sequence++;
  render();
};
app.ontoolcancelled = () => {
  failure = 'UNAVAILABLE';
  sequence++;
  render();
};
app.onhostcontextchanged = (patch) => {
  context = { ...context, ...patch };
  render();
};
app.onteardown = () => {
  closed = true;
  input = {};
  payload = undefined;
  meta = {};
  ui.unmount();
  return {};
};
render();
app
  .connect()
  .then(() => {
    context = app.getHostContext() ?? {};
    render();
  })
  .catch(() => {
    failure = 'UNAVAILABLE';
    render();
  });
