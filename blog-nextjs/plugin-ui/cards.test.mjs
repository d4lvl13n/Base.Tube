import { mountFixture } from './fixture-host.mjs';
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
    downloads = false,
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
  await page.evaluate(mountFixture, { html, data, input, locale, dark, tools, replies, width, downloads });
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

test('Q11 • missing display metadata never exposes the original channel URL', async (t) => {
  const { f } = await mount(t, 'audit', queued, {
    input: { channel: 'https://www.youtube.com/@nord/videos?si=private#hidden' },
  });
  assert.equal(await f.locator('h1').innerText(), 'Audit de chaîne');
  assert.doesNotMatch(await f.locator('main').innerText(), /private|hidden|youtube\.com/);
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

// Paid Studio actions. All calls are routed to the isolated MCP test host.
function toolRequest({ params: { name, arguments: args } }) {
  // The host allocates a fresh JSON-RPC progress token per request.
  return { name, arguments: args };
}
const operationId = '1c809218-8ba4-42ed-8737-75421e754882';
const projectId = projectUrl.split('/').at(-1);
const editId = 'cd1e9400-1b61-4d08-9eb3-189f920e6121';
const instruction = 'Remonter le prix à droite sans changer la composition.';
const pictureMeta = () => ({
  previews: Object.fromEntries(previews.map(({ label, dataUrl }) => [label, dataUrl])),
});
function ticket(status = 'quoted', edit = false) {
  const count = edit ? 1 : 3;
  const items = variants.slice(0, count).map(({ label }, index) => {
    const ready = status === 'succeeded' || (status === 'partial' && index !== 1);
    return {
      label,
      status: ready
        ? 'succeeded'
        : status === 'running'
          ? 'queued'
          : status === 'partial'
            ? 'failed'
            : status,
      ...(ready ? { versionId: '79f266f7-cbb0-430e-966d-a52a8106f4a' + (edit ? 7 : index) } : {}),
      quotedCredits: edit ? 18 : 15,
      capturedCredits: ready ? (edit ? 18 : 15) : 0,
    };
  });
  const capturedCredits = items.reduce((sum, i) => sum + i.capturedCredits, 0);
  const quotedCredits = edit ? 18 : 45;
  const reservedCredits = status === 'running' ? quotedCredits : 0;
  return {
    version: '1.0',
    operationId: edit ? editId : operationId,
    projectUrl,
    projectId,
    action: edit ? 'edit' : 'generate',
    count,
    ...(edit ? {} : { quality: 'high' }),
    title: compare.title,
    ...(edit
      ? { instruction, versionId: '79f266f7-cbb0-430e-966d-a52a8106f4a1' }
      : {
          direction:
            'A. Deux prix face à face, les deux cafés vus du dessus.\nB. Une tasse par couleur, prix en grand.\nC. Gros plan sur la crème et le contraste des prix.',
        }),
    status,
    quotedCredits,
    capturedCredits,
    reservedCredits,
    releasedCredits: status === 'partial' ? 15 : 0,
    availableCredits: (edit ? 55 : 100) - capturedCredits - reservedCredits,
    expiresAt: new Date(Date.now() + 600_000).toISOString(),
    retryAfterSeconds: 4,
    items,
    warnings: [],
  };
}
async function jpg(versionId) {
  const file = await sharp('public/images/plugin/coffee-B.png').resize(1280, 720).jpeg().toBuffer();
  return result(
    {
      version: '1.0',
      versionId,
      filename: 'version-b.jpg',
      mimeType: 'image/jpeg',
      width: 1280,
      height: 720,
      bytes: file.length,
      creditsCharged: 0,
    },
    { exportDataUrl: 'data:image/jpeg;base64,' + file.toString('base64') },
  );
}

test('Studio • no automatic credit reservation, double click, status, selected export, download and distinct edit approval', async (t) => {
  const ready = ticket('succeeded');
  const versionId = ready.items[1].versionId;
  const exported = await jpg(versionId);
  const warning = 'Style proposé — Image de référence « Rivages ».';
  const ctx = await mount(t, 'generation', { ...ticket(), warnings: [warning] }, {
    downloads: true,
    replies: [
      result(ticket('running')),
      result(ready, pictureMeta()),
      exported,
      result(ticket('quoted', true)),
      result(ticket('succeeded', true), pictureMeta()),
    ],
  });
  const { f, calls } = ctx;
  const styleNotice = f.getByText(warning, { exact: true });
  await styleNotice.waitFor();
  assert.equal(await styleNotice.count(), 1);
  assert.ok((await styleNotice.boundingBox()).y < (await f.locator('.decision button').boundingBox()).y);
  await capture(ctx, 'studio-quote', true);
  assert.deepEqual(await calls(), []);
  await f.locator('.decision button').evaluate((button) => {
    button.click();
    button.click();
  });
  await f.getByText('Actualisation automatique').waitFor();
  await capture(ctx, 'studio-working', true);
  const start = (await calls()).map(toolRequest);
  assert.deepEqual(start, [
    {
      name: 'generate_thumbnails',
      arguments: { operationId, expectedCredits: 45, confirmed: true, locale: 'fr' },
    },
  ]);

  await f.getByRole('button', { name: 'Choisir B' }).press('Enter');
  await capture(ctx, 'studio-results', true);
  assert.equal(await f.locator('img').count(), 3);
  assert.deepEqual(toolRequest((await calls())[1]), {
    name: 'get_generation_status',
    arguments: { operationId, locale: 'fr' },
  });
  await click(f, 'Agrandir B');
  assert.equal(await f.locator('.enlarged').getAttribute('src'), pictureMeta().previews.B);
  await click(f, 'Fermer l’aperçu');
  await click(f, 'Exporter B · JPEG');
  await click(f, 'Télécharger');
  const exportedCall = toolRequest((await calls())[2]);
  assert.deepEqual(exportedCall, {
    name: 'export_thumbnail',
    arguments: { versionId, format: 'jpeg', size: 'youtube', locale: 'fr' },
  });
  const downloaded = (await calls())[3];
  assert.equal(downloaded.method, 'ui/download-file');
  assert.equal(downloaded.params.contents[0].resource.blob, exported._meta.exportDataUrl.split(',')[1]);
  await click(f, 'Retoucher B');
  await f.locator('textarea').fill(instruction);
  await click(f, 'Obtenir le devis');
  await f.getByText('Confirmer la retouche · 18 crédits').waitFor();
  await capture(ctx, 'studio-edit', true);
  const args = (await calls())[4].params;
  assert.equal(args.name, 'quote_generation');
  assert.match(args.arguments.requestKey, /^[a-z0-9]{32}$/);
  assert.deepEqual(args.arguments, {
    requestKey: args.arguments.requestKey,
    action: 'edit',
    projectId,
    versionId,
    instruction,
    locale: 'fr',
  });
  assert.equal((await calls()).length, 5);
  await click(f, 'Confirmer la retouche · 18 crédits');
  await f.getByText('Terminé').waitFor();
  assert.deepEqual(toolRequest((await calls())[5]), {
    name: 'edit_thumbnail',
    arguments: { operationId: editId, expectedCredits: 18, confirmed: true, locale: 'fr' },
  });
  assert.equal((await calls()).length, 6);
});

test('Studio • lost confirmation response allows a status read only, partial charges and no private network requests', async (t) => {
  const ctx = await mount(t, 'generation', ticket(), {
    width: 390,
    locale: 'en',
    dark: true,
    replies: [failure('OUTCOME_UNKNOWN'), result(ticket('partial'), pictureMeta())],
  });
  const { f, calls } = ctx;
  await click(f, 'Generate · 45 credits');
  await f.getByRole('alert').waitFor();
  assert.equal(await f.locator('.decision button').count(), 0);
  await click(f, 'Check status');
  await f.getByText('Partly complete').waitFor();
  await capture(ctx, 'studio-partial', true);
  assert.equal(await f.getByRole('button', { name: 'Failed B 0 credits', exact: true }).isEnabled(), false);
  assert.deepEqual(await f.locator('.ledger strong').allTextContents(), [
    '30 credits',
    '15 credits',
    '70 credits',
  ]);
  await f.getByRole('button', { name: /Select C/ }).click();
  await f.getByText('Export C · JPEG').waitFor();
  assert.deepEqual(
    (await calls()).map((a) => a.params.name),
    ['generate_thumbnails', 'get_generation_status'],
  );
});

test('Studio • an edit quote can be declined or retried with the same request key without a debit', async (t) => {
  const { f, calls } = await mount(t, 'generation', ticket('succeeded'), {
    meta: pictureMeta(),
    replies: [failure('AUTH_REQUIRED'), result(ticket('quoted', true))],
  });
  await f.getByRole('button', { name: /Choisir B/ }).click();
  await click(f, 'Retoucher B');
  await f.locator('textarea').fill(instruction);
  await click(f, 'Obtenir le devis');
  await f.getByRole('alert').waitFor();
  await click(f, 'Obtenir le devis');
  await click(f, 'Retour aux résultats');
  await f.getByText('Exporter B · JPEG').waitFor();
  const actions = await calls();
  assert.deepEqual(
    actions.map((a) => a.params.name),
    ['quote_generation', 'quote_generation'],
  );
  assert.deepEqual(toolRequest(actions[0]), toolRequest(actions[1]));
});

test('Studio • block underfunded, malformed and stale quotes, cross-operation replies, mismatched export and private URLs', async (t) => {
  const { f, calls, page } = await mount(
    t,
    'generation',
    { ...ticket(), availableCredits: 12 },
    {
      width: 320,
      replies: [result({ ...ticket('succeeded'), operationId: editId }, pictureMeta()), await jpg(editId)],
    },
  );
  await f.getByText(/Solde insuffisant/).waitFor();
  assert.equal(await f.locator('.decision button').count(), 0);
  const notify = async (data) => page.evaluate((params) => window.host.notify('tool-result', params), data);
  await notify(result({ ...ticket(), expiresAt: '2010-01-01T00:00:00.000Z' }));
  await f.getByText(/a expiré/).waitFor();
  assert.equal(await f.locator('.decision button').count(), 0);
  await notify(result({ ...ticket(), quotedCredits: 1 }));
  await f.getByRole('alert').waitFor();
  assert.equal(await f.locator('button').count(), 0);
  await notify(result(ticket('running')));
  await click(f, 'Vérifier le statut');
  await f.getByRole('alert').waitFor();
  assert.equal(await f.locator('img').count(), 0);
  await notify(
    result(ticket('succeeded'), { previews: { A: 'https://files.example.invalid/private-image' } }),
  );
  await click(f, 'Exporter A · JPEG');
  await f.getByRole('alert').waitFor();
  assert.equal(await f.locator('img').count(), 0);
  assert.deepEqual(
    (await calls()).map((a) => a.params.name),
    ['get_generation_status', 'export_thumbnail'],
  );
});

test('Studio • standalone export in hosts without downloads, only valid image data and canonical filename', async (t) => {
  const data = await jpg(editId);
  const ctx = await mount(t, 'generation', data.structuredContent, {
    meta: data._meta,
    input: { versionId: editId },
    tools: false,
    width: 320,
  });
  await ctx.f.getByText(/Enregistrez l’image/).waitFor();
  await capture(ctx, 'studio-export', true);
  await ctx.page.evaluate((params) => window.host.notify('tool-result', params), {
    ...data,
    structuredContent: { ...data.structuredContent, filename: '../unsafe.jpg' },
  });
  await ctx.f.getByRole('alert').waitFor();
  assert.equal(await ctx.f.locator('img').count(), 0);
  assert.deepEqual(await ctx.calls(), []);
});

test('Studio • read-only host, mobile to desktop, dark and light, no automatic requests', async (t) => {
  const ctx = await mount(t, 'generation', ticket('succeeded'), { meta: pictureMeta(), tools: false });
  for (const width of [320, 390, 768]) {
    await ctx.page.setViewportSize({ width, height: 1600 });
    for (const theme of ['dark', 'light']) {
      await ctx.page.evaluate((theme) => window.host.notify('host-context-changed', { theme }), theme);
      await ctx.f.locator('html[data-theme=' + theme + ']').waitFor();
      await capture(ctx, 'studio-' + width + '-' + theme, true);
    }
  }
  assert.equal(await ctx.f.locator('.actions').count(), 0);
  assert.deepEqual(await ctx.calls(), []);
});

test('Studio • quote expires on screen and cannot trigger an action', async (t) => {
  const expiresAt = new Date(2026, 1, 1, 0, 1, 10).toISOString();
  const { f, page, calls } = await mount(t, 'generation', { ...ticket(), expiresAt }, { clock: true });
  await f.locator('.decision button').waitFor();
  await page.clock.fastForward(10_100);
  await f.getByText(/a expiré/).waitFor();
  assert.equal(await f.locator('.decision button').count(), 0);
  assert.deepEqual(await calls(), []);
});

test('Studio • one status read in flight at a time, delay, stop on auth loss and teardown', async (t) => {
  const { f, page, calls, reply } = await mount(t, 'generation', ticket('running'), { clock: true });
  await f.getByText('Actualisation automatique').waitFor();
  await page.clock.fastForward(3900);
  assert.deepEqual(await calls(), []);
  await page.clock.fastForward(100);
  await f.locator('button:disabled').filter({ hasText: 'Vérifier le statut' }).waitFor();
  await page.clock.fastForward(10_000);
  assert.equal((await calls()).length, 1);
  await reply(failure('AUTH_REQUIRED'));
  await f.getByRole('alert').waitFor();
  await page.clock.fastForward(120_000);
  assert.equal((await calls()).length, 1);
  await page.evaluate(() => window.host.send({ method: 'ui/resource-teardown', params: {}, id: 111 }));
  await f.locator('h1').waitFor({ state: 'detached' });
  assert.equal(await f.locator('main').innerText(), '');
});

test('Studio • a failed B never shifts C, missing C preview still selects and exports C', async (t) => {
  const partial = ticket('partial');
  const versionId = partial.items[2].versionId;
  const ctx = await mount(t, 'generation', partial, {
    locale: 'en',
    width: 390,
    meta: { previews: { A: pictureMeta().previews.A } },
    replies: [await jpg(versionId)],
  });
  const { f, calls } = ctx;
  assert.equal(await f.locator('.tiles img').count(), 1);
  assert.equal(await f.getByRole('button', { name: 'Failed B 0 credits' }).isEnabled(), false);
  await f.getByRole('button', { name: /Select.*Preview unavailable C/ }).press('Enter');
  await capture(ctx, 'studio-missing-preview', true);
  await click(f, 'Export C · JPEG');
  await f.getByText('Save the image above, or request the file in chat.').waitFor();
  assert.deepEqual((await calls()).map(toolRequest), [
    { name: 'export_thumbnail', arguments: { versionId, format: 'jpeg', size: 'youtube', locale: 'en' } },
  ]);
});

test('Studio • compare three real-image variants and export the selected one only', async t => {
  const ready = ticket('succeeded');
  const outputs = ready.items.map(({versionId}) => ({versionId, assetId:versionId}));
  const ctx = await mount(t, 'generation', {version:'1.0',projectId, projectUrl, creditsCharged:0, outputs}, {
    meta:{locale:'fr', previews:Object.values(pictureMeta().previews)}, width:360,
    replies:[await jpg(outputs[1].versionId)],
  });
  const {f,calls}=ctx;
  await f.getByRole('button',{name:'B',exact:true}).click();
  await f.getByRole('button',{name:'Aperçu mobile'}).click();
  await f.locator('.design-preview.phone span').waitFor();
  await f.getByRole('button',{name:/Exporter en JPEG · B/}).click();
  await f.locator('.design-choices button:not([disabled])').first().waitFor();
  const tools=await calls();
  assert.equal(tools.length,1);
  assert.equal(tools[0].params.name,'export_thumbnail');
  assert.equal(tools[0].params.arguments.versionId,outputs[1].versionId);
});
