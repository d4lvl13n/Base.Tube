import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import sharp from 'sharp';
import axeCore from 'axe-core';
import {
  images,
  compare,
  single,
  variants,
  queued,
  completed,
  auditRef,
  saved,
  result,
  failure,
  youtube,
  projectUrl,
} from './fixtures.mjs';

const output = process.env.UI_EVIDENCE || 'output/playwright';
let browser,
  previews = [];
before(async () => {
  await mkdir(output, { recursive: true });
  browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || undefined });
  for (const name of ['A', 'B', 'C']) {
    const img = await sharp('public/images/plugin/coffee-' + name + '.png')
      .resize(320, 180)
      .webp()
      .toBuffer();
    previews.push({
      label: variants[previews.length].label,
      dataUrl: 'data:image/webp;base64,' + img.toString('base64'),
    });
  }
});
after(async () => browser?.close());

async function mount(
  t,
  kind,
  content,
  {
    input = {},
    locale = 'fr',
    width = 768,
    dark = false,
    tools = true,
    clock = false,
    meta = {},
    replies = [],
  } = {},
) {
  const page = await browser.newPage({ viewport: { width, height: 1600 }, reducedMotion: 'reduce' });
  page.setDefaultTimeout(10000);
  const errors = [],
    network = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text().slice(0, 200));
  });
  await page.route('**/*', (route) => {
    network.push(route.request().url());
    return route.abort();
  });
  await page.route('https://host.example.invalid/', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' }),
  );
  await page.goto('https://host.example.invalid/');
  t.after(async () => {
    await page.close();
    assert.deepEqual(errors, []);
    assert.deepEqual(network, []);
  });
  if (clock) {
    await page.clock.install({ time: new Date(2026, 1, 1) });
    await page.clock.pauseAt(new Date(2026, 1, 1, 0, 1));
  }
  const html = await readFile('plugin-ui/dist/' + kind + '-v1.html', 'utf8');
  const data = result(content, { locale, previews, ...meta });
  await page.evaluate(
    ({ html, data, input, locale, dark, tools, replies, width }) => {
      document.body.style.margin = 0;
      const frame = document.createElement('iframe');
      frame.sandbox = 'allow-scripts';
      frame.style = 'display:block;width:100%;height:1500px;border:none';
      const csp = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:";
      frame.srcdoc = html.replace(
        '<head>',
        '<head><meta http-equiv="Content-Security-Policy" content="' + csp + '">',
      );
      const send = (message) => frame.contentWindow.postMessage({ jsonrpc: '2.0', ...message }, '*');
      const notify = (method, params) => send({ method: 'ui/notifications/' + method, params });
      window.host = { actions: [], notify, send, held: [] };
      window.addEventListener('message', (event) => {
        if (event.source !== frame.contentWindow) return;
        const { id, method, params } = event.data;
        if (method === 'ui/initialize') {
          send({
            id,
            result: {
              protocolVersion: params.protocolVersion,
              hostInfo: { name: 'MCP browser fixture', version: '1.0' },
              hostCapabilities: { openLinks: {}, ...(tools ? { serverTools: {} } : {}) },
              hostContext: {
                theme: dark ? 'dark' : 'light',
                locale,
                displayMode: 'inline',
                availableDisplayModes: ['inline', 'fullscreen'],
                containerDimensions: { width },
              },
            },
          });
        } else if (method === 'ui/notifications/initialized') {
          notify('tool-input', { arguments: input });
          notify('tool-result', data);
        } else if (method === 'ui/notifications/size-changed') {
          if (params.height) frame.style.height = Math.ceil(params.height) + 'px';
        } else if (id !== undefined) {
          window.host.actions.push({ method, params });
          if (method === 'tools/call') {
            const response = replies.shift();
            if (response) send({ id, result: response });
            else window.host.held.push(id);
          } else if (method === 'ui/request-display-mode') {
            send({ id, result: { mode: params.mode } });
            notify('host-context-changed', { displayMode: params.mode });
          } else send({ id, result: {} });
        }
      });
      document.body.append(frame);
    },
    { html, data, input, locale, dark, tools, replies, width },
  );
  const f = page.frameLocator('iframe');
  await f.locator('h1,[role=alert]').first().waitFor();
  const calls = () => page.evaluate(() => window.host.actions);
  const reply = async (value) =>
    page.evaluate((v) => window.host.send({ id: window.host.held.shift(), result: v }), value);
  return { page, f, calls, reply };
}

const click = (f, name) => f.getByRole('button', { name, exact: true }).click();
async function capture({ page, f }, name, checkAxe = false) {
  const frame = page.frames()[1];
  assert.equal(await frame.evaluate(() => document.scripts.length), 1);
  await writeFile(output + '/' + name + '.aria.txt', await f.locator('main').ariaSnapshot());
  await f
    .locator('main')
    .evaluate(async (node) => Promise.all([...node.querySelectorAll('img')].map((img) => img.decode())));
  const dims = await frame.evaluate(() => [
    document.documentElement.scrollWidth,
    innerWidth,
    document.querySelector('main').offsetHeight,
  ]);
  assert(dims[0] <= dims[1], name + ' overflows ' + dims);
  await page.locator('iframe').evaluate((iframe, height) => {
    iframe.style.height = height + 'px';
  }, dims[2]);
  await page.locator('iframe').screenshot({ path: output + '/' + name + '.png', animations: 'disabled' });
  if (checkAxe) {
    await frame.evaluate(axeCore.source);
    const violations = await frame.evaluate(async () => {
      const result = await window.axe.run(document, {
        runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
      });
      return result.violations.map((v) => [v.id, v.nodes.map((n) => [n.target, n.failureSummary])]);
    });
    await writeFile(output + '/' + name + '.json', JSON.stringify(violations, null, 2));
    assert.deepEqual(violations, [], name + ' accessibility');
  }
}
test('Q04/Q12 • compare, restore order, choose A against recommendation B and save only A', async (t) => {
  const ctx = await mount(t, 'compare', compare, { input: { images }, replies: [result(saved)] });
  const { f, calls } = ctx;
  await capture(ctx, 'compare-desktop', true);
  await click(f, 'Flou');
  await click(f, 'Gris');
  await click(f, 'Mini');
  await click(f, 'Durée');
  await click(f, 'Fil');
  await click(f, 'Fil sombre');
  await click(f, 'Mobile');
  await click(f, 'Mélanger');
  assert.notDeepEqual(await f.locator('.letter').allTextContents(), ['A', 'B', 'C']);
  await f.getByRole('button', { name: 'Choisir A' }).press('Enter');
  await click(f, 'Rétablir');
  assert.deepEqual(await f.locator('.letter').allTextContents(), ['A', 'B', 'C']);
  await click(f, 'Préparer dans le Studio · A');
  const direction = 'Déplacer l’étiquette 20 € en haut à gauche.';
  await f.locator('textarea').fill(direction);
  await f.locator('input').last().fill('pt-BR');
  assert.deepEqual(await calls(), []);
  await capture(ctx, 'compare-selection', true);
  await click(f, 'Créer le projet privé');
  await f.locator('.success').waitFor();
  const actions = await calls();
  assert.equal(actions.length, 1);
  const { requestKey, ...args } = actions[0].params.arguments;
  assert.match(requestKey, /^[a-zA-Z0-9_-]{12,64}$/);
  assert.deepEqual(args, {
    source: 'image',
    title: compare.title,
    direction,
    contentLanguage: 'pt-BR',
    locale: 'fr',
    variantRef: variants[0].variantRef,
    image: images[0],
  });
  await click(f, 'Ouvrir mon projet');
  assert.deepEqual((await calls())[1], { method: 'ui/open-link', params: { url: projectUrl } });
});

test('Q02/Q09/Q12 • OAuth challenge preserves B and same key, no duplicate click or silent replay', async (t) => {
  const ctx = await mount(t, 'compare', compare, {
    input: { images },
    width: 320,
    dark: true,
    replies: [failure('AUTH_REQUIRED')],
  });
  const { f, page, calls, reply } = ctx;
  await capture(ctx, 'compare-320-dark', true);
  await click(f, 'Plein écran');
  await f.getByTitle('Quitter le plein écran').waitFor();
  await f.getByRole('button', { name: /Choisir B/ }).press('Space');
  await click(f, 'Préparer dans le Studio · B');
  await f.locator('textarea').fill('Nouveau titre de 20 €');
  await click(f, 'Créer le projet privé');
  await f.getByRole('alert').waitFor();
  assert.match(await f.getByRole('alert').innerText(), /Reliez/);
  assert.equal((await calls()).length, 2);
  await page.evaluate(() => window.host.notify('host-context-changed', { theme: 'light' }));
  await f.locator('html[data-theme=light]').waitFor();
  assert.equal((await calls()).length, 2);
  await f.locator('.editor .primary').evaluate((btn) => {
    btn.click();
    btn.click();
  });
  await f.getByText('Enregistrement…').waitFor();
  const [, first, again] = await calls();
  assert.deepEqual(first.params.arguments, again.params.arguments);
  assert.equal(first.params.arguments.variantRef, variants[1].variantRef);
  assert.deepEqual(first.params.arguments.image, images[1]);
  assert.equal((await calls()).length, 3);
  assert.equal(await f.locator('.success').count(), 0);
  await reply(failure('FILE_EXPIRED'));
  await f.getByText(/Joignez à nouveau/).waitFor();
  assert.equal(await f.locator('.editor .primary').count(), 0);
  await click(f, 'Vérifier une consigne sans image');
  assert.match(await f.locator('.editor').textContent(), /texte seul/);
  await f.locator('textarea').fill('Un autre choix');
  await click(f, 'Créer le projet privé');
  await f.getByText('Enregistrement…').waitFor();
  assert.notEqual((await calls())[3].params.arguments.requestKey, first.params.arguments.requestKey);
  assert.equal((await calls())[3].params.arguments.source, 'brief');
  assert.equal((await calls())[3].params.arguments.image, undefined);
  await reply(result({ ...saved, status: 'replayed', source: 'brief', imageImported: false }));
  await f.getByText(/Déjà enregistré/).waitFor();
});

test('Q07/Q12 • YouTube saves text only, title retained, no automatic import', async (t) => {
  const ctx = await mount(
    t,
    'thumbnail',
    { ...single, titleOrigin: 'youtube' },
    {
      input: { youtubeUrl: youtube + '&feature=share' },
      width: 390,
      replies: [result({ ...saved, source: 'brief', imageImported: false })],
    },
  );
  const { f, calls } = ctx;
  await capture(ctx, 'thumbnail-390', true);
  await click(f, 'Source sur YouTube');
  await click(f, 'Préparer la consigne seule');
  await click(f, 'Créer le projet privé');
  await f.getByText('Consigne seule').waitFor();
  const [link, action] = await calls();
  assert.equal(link.params.url, youtube);
  assert.equal(action.params.arguments.source, 'brief');
  assert.equal(action.params.arguments.title, single.title);
  assert.equal(action.params.arguments.image, undefined);
  assert.equal(action.params.arguments.variantRef, undefined);
});

test('Q04/Q08/Q14 • English measurements, no image after OAuth, no host tools', async (t) => {
  const data = {
    ...single,
    variant: { ...variants[0], croppedTo16x9: true, belowHd: true, width: 240, height: 320 },
    analysis: 'measurements_only',
    nextTest: null,
    findings: [],
    strengths: [],
    title: null,
    titleOrigin: 'missing',
    warnings: ['Daily quota reached.'],
  };
  const ctx = await mount(t, 'thumbnail', data, {
    tools: false,
    width: 320,
    dark: true,
    locale: 'en',
    meta: { previews: [] },
  });
  const { f, calls } = ctx;
  await capture(ctx, 'thumbnail-measures-dark', true);
  assert.match(await f.locator('main').innerText(), /Daily quota reached/);
  await f.locator('.more > summary').click();
  await f.locator('.lines > details > summary').click();
  assert.equal(await f.locator('dd').count(), 7);
  await click(f, 'Prepare text brief');
  await f.getByText(/Ask in chat/).waitFor();
  assert.equal(await f.locator('.editor .primary').count(), 0);
  assert.deepEqual(await calls(), []);
});

test('Q07 • supplied title is text, invalid preview rejected, hostile project link is never a destination', async (t) => {
  const title = '<img src=https://files.example.invalid/tracker onerror=alert(1)>';
  const ctx = await mount(
    t,
    'compare',
    { ...compare, title, recommendation: null },
    { width: 390, meta: { previews: [{ label: 'A', dataUrl: 'https://files.example.invalid/attack' }] } },
  );
  const { f, page, calls } = ctx;
  await f.getByText('Aucune préférence nette').waitFor();
  assert.equal(await f.locator('img').count(), 0);
  assert.match(await f.locator('main').textContent(), /onerror=alert/);
  assert.deepEqual(await calls(), []);
  const projectCtx = await mount(t, 'project', {
    ...saved,
    projectUrl: projectUrl + '?goto=https://files.example.invalid/',
  });
  assert.equal(await projectCtx.f.locator('button').count(), 0);
  assert.deepEqual(await projectCtx.calls(), []);
  await page.bringToFront();
});

test('Q11/Q12 • queued → manual read → experiment, uses immutable refs only', async (t) => {
  const ctx = await mount(t, 'audit', queued, {
    width: 390,
    meta: { channel: '@nord' },
    replies: [result(completed), result({ ...saved, source: 'experiment', imageImported: false })],
  });
  const { f, calls } = ctx;
  await capture(ctx, 'audit-queued', true);
  await click(f, 'Actualiser');
  await f.getByText(completed.report.channelName).waitFor();
  await capture(ctx, 'audit-report', true);
  await click(f, 'Préparer ce test dans le Studio');
  assert.equal(await f.locator('textarea').isEditable(), false);
  assert.equal(await f.locator('input').first().inputValue(), completed.report.tests[0].videoTitle);
  await click(f, 'Créer le projet privé');
  await f.locator('.success').waitFor();
  assert.equal((await calls()).length, 2);
  const [read, write] = await calls();
  assert.equal(read.params.name, 'get_audit_report');
  assert.deepEqual(read.params.arguments, { auditRef, locale: 'fr' });
  assert.equal(write.params.name, 'create_studio_project');
  const { requestKey, ...args } = write.params.arguments;
  assert.ok(requestKey);
  assert.deepEqual(args, {
    source: 'experiment',
    locale: 'fr',
    auditRef,
    testRef: completed.report.tests[0].testRef,
  });
});

test('Q14 • private replay EN in dark mode, valid canonical project link', async (t) => {
  const ctx = await mount(
    t,
    'project',
    { ...saved, status: 'replayed' },
    { width: 320, dark: true, locale: 'en' },
  );
  await capture(ctx, 'project-dark', true);
  await click(ctx.f, 'Open my project');
  assert.equal((await ctx.calls())[0].params.url, projectUrl);
});

test('Q10/Q11 • uncertain, failed and unsupported reports have no experiment action', async (t) => {
  const ctx = await mount(
    t,
    'audit',
    { ...queued, status: 'outcome_unknown', failureCode: 'OUTCOME_UNKNOWN', retryAfterSeconds: null },
    {
      input: { auditRef },
      width: 390,
      locale: 'en',
      replies: [result({ ...completed, auditRef: 'aud_yyyyyyyyyyyyyyyyyyyyyyyy' })],
    },
  );
  await ctx.f.getByText(/Outcome uncertain/).waitFor();
  await click(ctx.f, 'Refresh');
  await ctx.f.getByRole('alert').waitFor();
  assert.equal(await ctx.f.locator('article').count(), 0);
  await ctx.page.evaluate(
    (data) => window.host.notify('tool-result', data),
    result({ ...queued, status: 'failed', failureCode: 'NO_PUBLIC_DATA', retryAfterSeconds: null }),
  );
  await ctx.f.getByText(/No public videos/).waitFor();
  assert.equal(await ctx.f.locator('button').count(), 0);
  await ctx.page.evaluate(
    (data) => window.host.notify('tool-result', data),
    result({ ...completed, report: { ...completed.report, mode: 'connected' } }),
  );
  await ctx.f.getByRole('alert').waitFor();
  assert.equal(await ctx.f.locator('article').count(), 0);
});

test('Q14 • automatic refresh respects retry delay, one in flight, stops on revocation', async (t) => {
  const ctx = await mount(
    t,
    'audit',
    { ...queued, retryAfterSeconds: 25 },
    { clock: true, input: { channel: '@nord' } },
  );
  const { page, f, calls, reply } = ctx;
  await page.clock.fastForward(24000);
  assert.deepEqual(await calls(), []);
  await page.clock.fastForward(1000);
  await f.getByText('Actualisation…').waitFor();
  await page.clock.fastForward(120000);
  assert.equal((await calls()).length, 1);
  await reply(failure('AUTH_REQUIRED'));
  await f.getByRole('alert').waitFor();
  await page.clock.fastForward(120000);
  assert.equal((await calls()).length, 1);
});

test('Q10/Q14 • ten automatic reads maximum, manual recovery still works', async (t) => {
  const ctx = await mount(t, 'audit', queued, { clock: true, input: { channel: '@nord' } });
  const { f, page, calls, reply } = ctx;
  for (let i = 0; i < 10; i++) {
    await page.clock.fastForward(i === 0 ? 15_000 : i === 1 ? 30_000 : 60_000);
    await f.getByText('Actualisation…').waitFor();
    assert.equal((await calls()).length, i + 1);
    await reply(result({ ...queued, status: 'running', report: null }));
    await f.getByText(/Analyse des vidéos publiques/).waitFor();
  }
  await f.getByText('Actualisation manuelle').waitFor();
  await page.clock.fastForward(120_000);
  assert.equal((await calls()).length, 10);
  await f.getByRole('button', { name: 'Actualiser' }).evaluate((el) => el.click());
  await f.getByText('Actualisation…').waitFor();
  await reply(result({ ...completed, report: { ...completed.report, tests: [] } }));
  await f.getByText(/observations ne suffisent/).waitFor();
  assert.equal((await calls()).length, 11);
  await page.clock.fastForward(120_000);
  assert.equal((await calls()).length, 11);
});

test('Q14 • hidden iframe signals stop refresh, teardown clears previous data', async (t) => {
  const ctx = await mount(t, 'audit', queued, { clock: true, input: { channel: '@nord' } });
  const { f, page, calls } = ctx;
  await f.locator('main').evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await f.getByText('Actualisation manuelle').waitFor();
  await page.clock.fastForward(120_000);
  assert.equal((await calls()).length, 0);
  await page.evaluate(() => window.host.send({ method: 'ui/resource-teardown', params: {}, id: 111 }));
  await f.locator('h1').waitFor({ state: 'detached' });
  assert.equal(await f.locator('main').innerText(), '');
});

test('Q04/Q12 • two variants tied, choose B in English, preserve original order and frame', async (t) => {
  const ctx = await mount(
    t,
    'compare',
    {
      ...compare,
      variants: variants.slice(0, 2),
      recommendation: null,
      strengths: [],
      findings: [],
      nextTest: null,
    },
    {
      input: { images: images.slice(0, 2) },
      locale: 'en',
      width: 390,
      replies: [result({ ...saved, status: 'replayed' })],
    },
  );
  const { f, calls } = ctx;
  await f.getByText('No clear preference').waitFor();
  await click(f, 'Shuffle');
  assert.deepEqual(await f.locator('.letter').allTextContents(), ['B', 'A']);
  await f.getByRole('button', { name: /Select B/ }).press('Enter');
  await click(f, 'Prepare in Studio · B');
  assert.equal(await f.locator('.editor .primary').isEnabled(), false);
  await f.locator('textarea').fill('Crop tighter');
  await click(f, 'Create private project');
  await f.locator('.success').waitFor();
  const args = (await calls())[0].params.arguments;
  assert.equal(args.locale, 'en');
  assert.equal(args.title, compare.title);
  assert.equal(args.variantRef, variants[1].variantRef);
  assert.deepEqual(args.image, images[1]);
});

for (const [kind, data] of Object.entries({ thumbnail: single, compare, audit: completed, project: saved })) {
  test('Q14 • ' + kind + ' • at 320/390/768 px, light/dark, host context updates', async (t) => {
    const ctx = await mount(t, kind, data, {
      input: kind === 'compare' ? { images } : kind === 'thumbnail' ? { image: images[0] } : {},
    });
    for (const width of [320, 390, 768]) {
      await ctx.page.setViewportSize({ width, height: 1600 });
      for (const theme of ['dark', 'light']) {
        await ctx.page.evaluate((theme) => window.host.notify('host-context-changed', { theme }), theme);
        await ctx.f.locator('html[data-theme=' + theme + ']').waitFor();
        await capture(ctx, kind + '-' + width + '-' + theme, true);
      }
    }
    assert.deepEqual(await ctx.calls(), []);
  });
}
