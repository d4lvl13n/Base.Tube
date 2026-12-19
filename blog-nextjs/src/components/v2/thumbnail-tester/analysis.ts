/**
 * Image loading and the simple, defensible measurements used by the
 * thumbnail tester. Everything here runs in the browser on a canvas:
 * no network, no model, no AI. Plain arithmetic on pixels.
 */

import { AW, AH, FEED_DARK, computeStats, crop, type VariantId, type VariantStats } from '../../../../plugin-ui/metrics';
export { BADGE_ZONE, FEED_DARK, FEED_LIGHT, VARIANT_IDS, computeStats, type VariantId, type VariantStats } from '../../../../plugin-ui/metrics';

export const ACCEPTED_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'image/avif',
  'image/bmp',
];
export const MAX_BYTES = 25 * 1024 * 1024;

export interface Variant {
  id: VariantId;
  fileName: string;
  fileBytes: number;
  sourceWidth: number;
  sourceHeight: number;
  /** Object URL of the copy cropped to 16:9 (used by every view). */
  url: string;
  aspectOk: boolean;
  belowHd: boolean;
  stats: VariantStats;
}

export class ImageLoadError extends Error {}

/* ─── Loading ─────────────────────────────────────────────── */

type Decoded = { source: CanvasImageSource; width: number; height: number; release: () => void };

async function decode(file: File): Promise<Decoded> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bmp = await createImageBitmap(file);
      return { source: bmp, width: bmp.width, height: bmp.height, release: () => bmp.close() };
    } catch {
      /* fall through to the <img> path */
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return {
      source: img,
      width: img.naturalWidth,
      height: img.naturalHeight,
      release: () => URL.revokeObjectURL(url),
    };
  } catch {
    URL.revokeObjectURL(url);
    throw new ImageLoadError('This file could not be read as an image. Try a JPG, PNG or WebP.');
  }
}

function toBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new ImageLoadError('Could not prepare the image.'))), 'image/png');
  });
}

export async function loadVariant(file: File, id: VariantId): Promise<Variant> {
  if (!ACCEPTED_TYPES.includes(file.type)) {
    throw new ImageLoadError('Use a JPG, PNG, WebP, GIF or AVIF image.');
  }
  if (file.size > MAX_BYTES) {
    throw new ImageLoadError('This image is over 25 MB. Export a smaller copy and try again.');
  }

  const decoded = await decode(file);
  try {
    const { width: sw, height: sh } = decoded;
    if (!sw || !sh) throw new ImageLoadError('This image has no readable size.');

    // Centre-crop to 16:9 so every view and every measurement uses the same frame.
    const target = 16 / 9;
    const { left: sx, top: sy, width: cw, height: ch } = crop(sw, sh);
    const outW = Math.min(cw, 1920);
    const outH = Math.round((outW * 9) / 16);
    const out = document.createElement('canvas');
    out.width = outW;
    out.height = outH;
    const octx = out.getContext('2d');
    if (!octx) throw new ImageLoadError('Your browser could not create a drawing surface.');
    octx.imageSmoothingQuality = 'high';
    octx.drawImage(decoded.source, sx, sy, cw, ch, 0, 0, outW, outH);

    const small = document.createElement('canvas');
    small.width = AW;
    small.height = AH;
    const sctx = small.getContext('2d', { willReadFrequently: true });
    if (!sctx) throw new ImageLoadError('Your browser could not create a drawing surface.');
    sctx.fillStyle = FEED_DARK;
    sctx.fillRect(0, 0, AW, AH);
    sctx.imageSmoothingQuality = 'high';
    sctx.drawImage(decoded.source, sx, sy, cw, ch, 0, 0, AW, AH);
    const { data } = sctx.getImageData(0, 0, AW, AH);

    const blob = await toBlob(out);

    return {
      id,
      fileName: file.name,
      fileBytes: file.size,
      sourceWidth: sw,
      sourceHeight: sh,
      url: URL.createObjectURL(blob),
      aspectOk: Math.abs(sw / sh - target) < 0.02,
      belowHd: sw < 1280 || sh < 720,
      stats: computeStats(data, AW, AH),
    };
  } finally {
    decoded.release();
  }
}

/* ─── Observations (never a score, never a winner) ───────── */

const pct = (v: number) => `${Math.round(v)}%`;
const times = (v: number) => `${v.toFixed(1)}x`;

function join(ids: string[]): string {
  if (ids.length <= 1) return ids.join('');
  return `${ids.slice(0, -1).join(', ')} and ${ids[ids.length - 1]}`;
}

interface Rank {
  hi: Variant;
  lo: Variant;
  hiV: number;
  loV: number;
}

function rank(variants: Variant[], pick: (s: VariantStats) => number): Rank {
  const sorted = [...variants].sort((a, b) => pick(b.stats) - pick(a.stats));
  const hi = sorted[0];
  const lo = sorted[sorted.length - 1];
  return { hi, lo, hiV: pick(hi.stats), loV: pick(lo.stats) };
}

export function buildObservations(variants: Variant[]): string[] {
  if (variants.length < 2) return [];
  const ids = join(variants.map((v) => v.id));
  const out: string[] = [];

  const bright = rank(variants, (s) => s.brightness);
  out.push(
    bright.hiV - bright.loV < 8
      ? `${ids} have a similar average brightness (${pct(bright.loV)} to ${pct(bright.hiV)}).`
      : `${bright.hi.id} is the brightest (${pct(bright.hiV)}) and ${bright.lo.id} the darkest (${pct(bright.loV)}).`
  );

  const tone = rank(variants, (s) => s.tonalRange);
  out.push(
    tone.hiV - tone.loV < 8
      ? `${ids} have a similar spread between light and dark (${pct(tone.loV)} to ${pct(tone.hiV)}).`
      : `${tone.hi.id} has the widest spread between its lightest and darkest parts (${pct(tone.hiV)}). ${tone.lo.id} has the narrowest (${pct(tone.loV)}).`
  );

  const glance = rank(variants, (s) => s.glanceRange);
  out.push(
    glance.hiV - glance.loV < 8
      ? `After a blur, ${ids} keep a similar light-to-dark difference (${pct(glance.loV)} to ${pct(glance.hiV)}).`
      : `After a blur, ${glance.hi.id} keeps the most light-to-dark difference (${pct(glance.hiV)}). ${glance.lo.id} keeps the least (${pct(glance.loV)}).`
  );

  const sat = rank(variants, (s) => s.saturation);
  out.push(
    sat.hiV - sat.loV < 8
      ? `${ids} are about equally colourful (average saturation ${pct(sat.loV)} to ${pct(sat.hiV)}).`
      : `${sat.hi.id} is the most colourful (average saturation ${pct(sat.hiV)}). ${sat.lo.id} is the least (${pct(sat.loV)}).`
  );

  const dark = rank(variants, (s) => s.edgeDark);
  if (dark.hiV < 10) {
    out.push('The outer edge of every variant stands out from a dark-mode feed background.');
  } else if (dark.hiV - dark.loV < 15) {
    out.push(
      `On a dark-mode feed, ${ids} blend into the background at the edges about equally (${pct(dark.loV)} to ${pct(dark.hiV)} of the outline).`
    );
  } else {
    out.push(
      `On a dark-mode feed, ${pct(dark.hiV)} of ${dark.hi.id}'s outer edge is barely distinguishable from the background, against ${pct(dark.loV)} for ${dark.lo.id}.`
    );
  }

  const light = rank(variants, (s) => s.edgeLight);
  if (light.hiV < 10) {
    out.push('The outer edge of every variant stands out from a light-mode feed background.');
  } else if (light.hiV - light.loV < 15) {
    out.push(
      `On a light-mode feed, ${ids} blend into the background at the edges about equally (${pct(light.loV)} to ${pct(light.hiV)} of the outline).`
    );
  } else {
    out.push(
      `On a light-mode feed, ${pct(light.hiV)} of ${light.hi.id}'s outer edge is barely distinguishable from the background, against ${pct(light.loV)} for ${light.lo.id}.`
    );
  }

  const badge = rank(variants, (s) => s.badgeDetail);
  if (badge.hiV < 1.5) {
    out.push('No variant has notably more detail than average in the corner the duration badge covers.');
  } else if (badge.hiV - badge.loV < 0.5) {
    out.push(`${ids} all have busy detail in the badge corner (${times(badge.loV)} to ${times(badge.hiV)} the image average).`);
  } else {
    out.push(
      `The duration badge covers the most detail on ${badge.hi.id} (${times(badge.hiV)} the image average) and the least on ${badge.lo.id} (${times(badge.loV)}).`
    );
  }

  const low = variants.filter((v) => v.belowHd);
  if (low.length) {
    const dims = low.map((v) => `${v.id} (${v.sourceWidth} x ${v.sourceHeight})`);
    out.push(
      `${join(dims)} ${low.length > 1 ? 'are' : 'is'} below 1280 x 720. YouTube's A/B test downscales every option to 480p if any one is below 720p.`
    );
  }
  const off = variants.filter((v) => !v.aspectOk);
  if (off.length) {
    out.push(
      `${join(off.map((v) => v.id))} ${off.length > 1 ? 'are' : 'is'} not 16:9, so ${off.length > 1 ? 'they are' : 'it is'} cropped to 16:9 here.`
    );
  }

  return out;
}
