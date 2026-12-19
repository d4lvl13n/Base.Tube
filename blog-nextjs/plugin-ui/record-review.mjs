// Local QA only. Replay SDK envelopes collected from the backend integration tests.
// CHROME_CHANNEL=chrome node plugin-ui/record-review.mjs /path/to/qa-responses.json
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, mkdir, writeFile, unlink } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { chromium } from 'playwright';
import sharp from 'sharp';
import { mountFixture } from './fixture-host.mjs';

const output = 'output/playwright';
const viewport = { width: 1440, height: 900 };
const cards = [
  ['thumbnail', 'preview_thumbnail', 'Aperçu mobile'],
  ['compare', 'compare_thumbnails', 'Sélection A, B ou C'],
  ['audit', 'get_audit_report', 'Audit de chaîne'],
  ['project', 'create_studio_project', 'Projet privé'],
];
const host = `<!doctype html><html lang="fr"><meta charset="utf-8"><style>
* { box-sizing:border-box }
body { margin:0; color:#f8f6f2; background:#141414; height:100vh; overflow:hidden; font:22px/1.45 system-ui,sans-serif }
header { display:flex; background:#ffdfb8; color:#25180b; padding:22px 48px; align-items:center; gap:30px }
header strong { text-transform:uppercase; font:700 19px/1.4 monospace; letter-spacing:1px; border-right:1px solid; padding-right:30px }
header span { font-weight:550 }
header b { margin-left:auto; font-size:18px }
main { height:calc(100vh - 76px); display:grid; grid-template-columns: 390px 890px; justify-content:space-between; align-items:center; padding:36px 52px }
section { max-height:750px; overflow:auto; border-radius:20px; background:white; scrollbar-width:none }
section iframe { background:white }
h1 { margin:22px 0 16px; font-size:49px; line-height:1.04; letter-spacing:-2.3px; font-weight:650; text-wrap:balance }
small { color:#ffa469; font:600 19px/1.3 monospace; letter-spacing:.2px }
p { color:#c8c8c8; margin:0; min-height:130px; text-wrap:pretty }
ol { padding:0; list-style:none; margin:42px 0 0; color:#a0a0a0 }
li { display:flex; align-items:center; gap:20px; padding:10px 0; border-top:1px solid #383838; font-size:19px }
li b { font:500 17px/1.5 monospace }
li.on { color:#ffb985; font-weight:600 }
</style>
<header><strong>Recette locale</strong><span>Hôte de test Playwright · Réponses locales de test du SDK</span><b>Hors production</b></header>
<main><aside><small>Base.Tube Thumbnail Studio</small><h1></h1><p></p><ol>
${cards.map((entry, i) => `<li><b>0${i + 1}</b>${entry[2]}</li>`).join('')}
</ol></aside><section data-mcp-frame></section></main></html>`;

async function verifyCoffee(response) {
  const compared = response.compare_thumbnails.result;
  const previews = compared._meta.previews;
  assert.deepEqual(
    previews.map((p) => p.label),
    ['A', 'B', 'C'],
  );
  assert.equal(response.preview_thumbnail.result._meta.previews[0].dataUrl, previews[0].dataUrl);
  for (const { label, dataUrl } of previews) {
    // Compression is lossy. Compare downsampled pixels to reject swapped or unrelated fixtures.
    const rgb = (input) => sharp(input).resize(64, 36).removeAlpha().raw().toBuffer();
    const reference = await rgb('public/images/plugin/coffee-' + label + '.png');
    const actual = await rgb(Buffer.from(dataUrl.split(',')[1], 'base64'));
    assert.equal(actual.length, reference.length);
    assert(
      actual.reduce((sum, v, i) => sum + Math.abs(v - reference[i]), 0) / actual.length < 6,
      'Wrong coffee ' + label,
    );
  }
  const project = response.create_studio_project;
  assert.equal(project.arguments.variantRef, compared.structuredContent.variants[1].variantRef);
  assert.equal(project.arguments.image.file_id, response.compare_thumbnails.arguments.images[1].file_id);
  assert.equal(project.result.structuredContent.imageImported, true);
}

test('Q14 • local SDK playback on the four French MCP Apps cards', async () => {
  const responses = JSON.parse(await readFile(process.argv[2], 'utf8'));
  await verifyCoffee(responses);
  await mkdir(output, { recursive: true });
  const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || undefined });
  const errors = [];
  let video;
  try {
    const page = await browser.newPage({
      viewport,
      locale: 'fr-FR',
      recordVideo: { dir: output, size: viewport },
    });
    video = page.video();
    page.setDefaultTimeout(7500);
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text().slice(0, 200));
    });
    await page.route('**/*', (route) => {
      errors.push('Unexpected request');
      return route.abort();
    });
    await page.route('https://host.example.invalid/', (route) =>
      route.fulfill({ contentType: 'text/html', body: host }),
    );
    await page.goto('https://host.example.invalid/');
    const frame = page.frameLocator('iframe');
    const pause = async (ms) => page.waitForTimeout(ms);
    const fit = async () => {
      const height = await frame.locator('main').evaluate((el) => el.offsetHeight);
      await page.locator('iframe').evaluate((el, h) => {
        el.style.height = h + 'px';
      }, height);
    };
    async function scene(i, title, note) {
      const [kind, tool] = cards[i];
      const { arguments: input, result: data } = responses[tool];
      assert.equal(data._meta?.locale ?? input.locale, 'fr');
      assert(!data.isError);
      await page.evaluate(
        ({ i, title, note }) => {
          document.querySelectorAll('li').forEach((item, n) => item.classList.toggle('on', i === n));
          document.querySelector('h1').textContent = title;
          document.querySelector('p').textContent = note;
          document.querySelector('section').replaceChildren();
        },
        { i, title, note },
      );
      await page.evaluate(mountFixture, {
        html: await readFile('plugin-ui/dist/' + kind + '-v1.html', 'utf8'),
        input,
        data,
        locale: 'fr',
        dark: false,
        tools: true,
        replies: [],
        width: 890,
      });
      await frame.locator('h1').waitFor();
      await frame
        .locator('main')
        .evaluate((el) => Promise.all([...el.querySelectorAll('img')].map((img) => img.decode())));
      await fit();
      await pause(150);
      assert.equal(await frame.locator('html').getAttribute('lang'), 'fr');
      assert.equal(await frame.locator('[role="alert"]').count(), 0);
    }
    const control = (name) => frame.getByRole('button', { name, exact: true });
    const capture = async (name) => {
      assert.deepEqual(await page.evaluate(() => window.host.actions), []);
      await page.screenshot({ path: output + '/qa-' + name + '.png' });
    };
    const note = async (text) =>
      page.locator('aside p').evaluate((p, t) => {
        p.textContent = t;
      }, text);
    await scene(
      0,
      'À taille mobile',
      'Sur la première miniature, les prix restent-ils lisibles en petit et en niveaux de gris ?',
    );
    await capture('thumbnail');
    await pause(2350);
    await control('Mini').click();
    await pause(1500);
    await control('Gris').click();
    await pause(1700);
    await control('Fil').click();
    await pause(1100);

    await scene(
      1,
      'Trois variantes',
      'Les trois fichiers café sont présentés dans leur ordre d’origine. La recommandation est une donnée de test.',
    );
    assert.deepEqual(await frame.locator('.letter').allTextContents(), ['A', 'B', 'C']);
    await pause(2700);
    for (const letter of ['A', 'B']) {
      await frame.getByRole('button', { name: 'Choisir ' + letter }).click();
      await control('Préparer dans le Studio · ' + letter).waitFor();
      assert.equal(await frame.locator('.tile[aria-pressed=true] .letter').innerText(), letter);
      await note(
        letter === 'A'
          ? 'A est sélectionnée. La consigne peut encore changer avant la préparation du projet.'
          : 'Le choix passe de A à B. Sélectionner une miniature ne lance aucune création.',
      );
      await fit();
      await capture('choice-' + letter);
      await pause(2450);
    }
    await control('Durée').click();
    await note('Sans le badge, le prix en bas à droite redevient visible sur B.');
    await pause(2000);
    await control('Durée').click();
    await pause(1450);
    await control('Préparer dans le Studio · B').click();
    await frame.locator('textarea').waitFor();
    await note('Le titre et la consigne restent modifiables. Le test s’arrête avant l’enregistrement.');
    await fit();
    const top = await frame.locator('.editor').evaluate((el) => el.offsetTop);
    await page.locator('section').evaluate((s, y) => s.scrollTo({ top: y - 170, behavior: 'smooth' }), top);
    await pause(520);

    await capture('brief');
    await pause(3100);

    await scene(
      2,
      'Audit de chaîne',
      'Cet autre test distingue les vidéos retenues des images examinées. Les observations proviennent du jeu de données local.',
    );
    assert.equal(await frame.locator('.counts b').count(), 2);
    await capture('audit');
    await pause(3200);
    await page.locator('section').evaluate((s) => s.scrollBy({ top: 375, behavior: 'smooth' }));
    await pause(2150);

    await scene(
      3,
      'Projet privé',
      'Le SDK local renvoie le projet de test associé au fichier B. Le lien reste fermé. Aucun crédit n’est utilisé.',
    );
    await frame.locator('.success').waitFor();
    await capture('project');
    await pause(3600);
    await page.close();
  } finally {
    await browser.close();
  }
  assert.deepEqual(errors, []);
  const path = output + '/recette-locale-fr.mp4';
  execFileSync('ffmpeg', [
    '-hide_banner',
    '-loglevel',
    'error',
    '-y',
    '-i',
    await video.path(),
    '-ss',
    '0.35',
    '-an',
    '-vcodec',
    'libx264',
    '-preset',
    'veryfast',
    '-crf',
    '15',
    '-pix_fmt',
    'yuv420p',
    '-movflags',
    '+faststart',
    path,
  ]);
  await unlink(await video.path());
  const sha = createHash('sha256')
    .update(await readFile(path))
    .digest('hex');
  await writeFile(path + '.sha256', sha + '  recette-locale-fr.mp4\n');
  console.log(path, sha);
});
