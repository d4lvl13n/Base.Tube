import assert from 'node:assert/strict';
import { readFile, readdir, writeFile, mkdir } from 'node:fs/promises';
import { test } from 'node:test';
import { build } from 'esbuild';
import sharp from 'sharp';
import { chromium } from 'playwright';
import metrics from './dist/metrics.cjs';

const { computeStats, crop, AW, AH, FEED_DARK } = metrics;
const output = process.env.UI_EVIDENCE || 'output/playwright';

test('S01 centre crop, RGBA and seven measurements', () => {
  assert.deepEqual(crop(1280, 720), { width: 1280, height: 720, left: 0, top: 0 });
  assert.deepEqual(crop(180, 321), { width: 180, height: 101, left: 0, top: 110 });
  assert.deepEqual(crop(321, 90), { width: 160, height: 90, left: 80, top: 0 });
  assert.throws(() => crop(0, 0));
  assert.throws(() => computeStats(new Uint8Array(0), AW, AH));
  const white = computeStats(new Uint8ClampedArray(AW * AH * 4).fill(255), AW, AH);
  assert(Math.abs(white.brightness - 100) < 1e-10);
  assert.deepEqual(
    { ...white, brightness: Math.round(white.brightness) },
    {
      brightness: 100,
      tonalRange: 0,
      glanceRange: 0,
      saturation: 0,
      edgeDark: 0,
      edgeLight: 100,
      badgeDetail: 1,
    },
  );
});

// Exercise the actual local-only web tester, including the browser's image decoder.
test('Q05 • Sharp vs Chromium. Identical stats on identical RGBA, then independent decoding', async (t) => {
  const b = await chromium.launch({ channel: process.env.CHROME_CHANNEL || undefined });
  t.after(() => b.close());
  const page = await b.newPage();
  const script = await build({
    entryPoints: ['src/components/v2/thumbnail-tester/analysis.ts'],
    bundle: true,
    globalName: 'tester',
    write: false,
  });
  await page.addScriptTag({ content: script.outputFiles[0].text });
  const dir = 'public/images/ai-thumbnails/examples';
  const cases = [];
  for (const name of (await readdir(dir)).filter((n) => n.endsWith('.webp')).sort()) {
    cases.push([name, await readFile(`${dir}/${name}`), 'image/webp']);
  }
  const svg =
    '<svg width="640" height="807" xmlns="http://www.w3.org/2000/svg"><rect x="20" y="170" width="600" height="400" fill="#fd7020" fill-opacity="0.35"/><circle cx="200" cy="410" r="95" fill="#fff"/></svg>';
  cases.push(['transparency.png', await sharp(Buffer.from(svg)).png().toBuffer(), 'image/png']);
  cases.push([
    'orientation.jpg',
    await sharp(cases[3][1]).withMetadata({ orientation: 6 }).jpeg().toBuffer(),
    'image/jpeg',
  ]);
  cases.push([
    'uniform.png',
    await sharp({ create: { width: 640, height: 360, channels: 3, background: FEED_DARK } })
      .png()
      .toBuffer(),
    'image/png',
  ]);
  const deltas = {};
  const failures = [];
  assert(cases.length >= 20);
  for (const [name, file, mime] of cases) {
    const { width, height } = (await sharp(file).metadata()).autoOrient;
    // The MCP file reader normalizes orientation, strips metadata and re-encodes.
    const oriented = sharp(file).autoOrient().toColourspace('srgb');
    const normalized = await (
      mime === 'image/png'
        ? oriented.png()
        : mime === 'image/jpeg'
          ? oriented.jpeg({ quality: 94, chromaSubsampling: '4:4:4' })
          : oriented.webp({ quality: 94 })
    ).toBuffer();
    const rgba = await sharp(normalized)
      .rotate()
      .extract(crop(width, height))
      .flatten({ background: FEED_DARK })
      .resize(AW, AH, { fit: 'fill', kernel: 'cubic' })
      .ensureAlpha()
      .raw()
      .toBuffer();
    const [stats, web] = await page.evaluate(
      async ({ pixels, image, name, mime }) => {
        const decode = (s) => Uint8ClampedArray.from(atob(s), (x) => x.charCodeAt(0));
        const data = decode(pixels);
        const variant = await window.tester.loadVariant(new File([decode(image)], name, { type: mime }), 'A');
        URL.revokeObjectURL(variant.url);
        return [window.tester.computeStats(data, 320, 180), variant.stats];
      },
      { pixels: rgba.toString('base64'), image: file.toString('base64'), name, mime },
    );
    assert.deepEqual(stats, computeStats(rgba, AW, AH));
    deltas[name] = {};
    for (const [key, v] of Object.entries(web)) {
      const delta = Math.abs(v - stats[key]);
      deltas[name][key] = Number(delta.toFixed(5));
      if (delta > (key === 'badgeDetail' ? 0.15 : 2)) failures.push([name, key, delta]);
    }
  }
  await mkdir(output, { recursive: true });
  await writeFile(`${output}/metrics.json`, JSON.stringify(deltas, null, 2));
  assert.deepEqual(failures, []);
});
