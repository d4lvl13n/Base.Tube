/** Portable S01 analysis. Expects oriented, centred 16:9 RGBA over FEED_DARK. */
export type VariantId = 'A' | 'B' | 'C';
export const VARIANT_IDS: VariantId[] = ['A', 'B', 'C'];

/** Feed background colours the outline check compares against. */
export const FEED_DARK = '#0f0f0f';
export const FEED_LIGHT = '#ffffff';

/** Below this WCAG contrast ratio two tones are barely distinguishable. */
const BLEND_RATIO = 1.5;

/** Analysis copy size (16:9). */
export const AW = 320;
export const AH = 180;

/** Outer band (in analysis pixels) compared with the feed background. */
const RING = 5;

/** Box-blur radius (analysis pixels) for the "at a glance" measure: about 2% of the width. */
const GLANCE_RADIUS = 7;

/**
 * Patch under a typical desktop duration badge, as fractions of the image.
 * Roughly 13% wide by 11% tall, sitting a few pixels in from the corner.
 */
export const BADGE_ZONE = { x0: 0.853, x1: 0.988, y0: 0.873, y1: 0.979 };

export interface VariantStats {
  /** Average brightness, 0 (black) to 100 (white). */
  brightness: number;
  /** Light-to-dark spread (5th to 95th percentile of brightness), 0 to 100. */
  tonalRange: number;
  /** The same spread after a blur of about 2% of the width, 0 to 100. */
  glanceRange: number;
  /** Average saturation of non-black pixels, 0 to 100. */
  saturation: number;
  /** Share (0 to 100) of the outer edge within 1.5:1 contrast of a dark feed. */
  edgeDark: number;
  /** Share (0 to 100) of the outer edge within 1.5:1 contrast of a light feed. */
  edgeLight: number;
  /** Edge strength under the badge patch divided by the image average. */
  badgeDetail: number;
}

export function crop(sw: number, sh: number) {
  if (!Number.isSafeInteger(sw) || !Number.isSafeInteger(sh) || sw <= 0 || sh <= 0) {
    throw new RangeError('Expected positive integer dimensions.');
  }
  const width = Math.min(sw, Math.round((sh * 16) / 9));
  const height = Math.min(sh, Math.round((sw * 9) / 16));
  return { left: Math.floor((sw - width) / 2), top: Math.floor((sh - height) / 2), width, height };
}

/* ─── Measurements ────────────────────────────────────────── */

const LIN = new Float32Array(256);
for (let i = 0; i < 256; i++) {
  const c = i / 255;
  LIN[i] = c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

const relLum = (r: number, g: number, b: number) => 0.2126 * LIN[r] + 0.7152 * LIN[g] + 0.0722 * LIN[b];
const contrastRatio = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

const BG_DARK_L = relLum(15, 15, 15);
const BG_LIGHT_L = 1;

function percentile(hist: Uint32Array, total: number, p: number): number {
  const target = total * p;
  let acc = 0;
  for (let i = 0; i < hist.length; i++) {
    acc += hist[i];
    if (acc >= target) return i;
  }
  return hist.length - 1;
}

function blurPass(
  src: Float32Array,
  dst: Float32Array,
  w: number,
  h: number,
  r: number,
  horizontal: boolean,
) {
  const len = horizontal ? w : h;
  const lines = horizontal ? h : w;
  const norm = 1 / (2 * r + 1);
  for (let line = 0; line < lines; line++) {
    for (let i = 0; i < len; i++) {
      let sum = 0;
      for (let k = -r; k <= r; k++) {
        const j = Math.min(len - 1, Math.max(0, i + k));
        sum += horizontal ? src[line * w + j] : src[j * w + line];
      }
      if (horizontal) dst[line * w + i] = sum * norm;
      else dst[i * w + line] = sum * norm;
    }
  }
}

function boxBlur(src: Float32Array, w: number, h: number, r: number): Float32Array {
  // Two horizontal + vertical passes approximate a Gaussian blur.
  const t1 = new Float32Array(src.length);
  const t2 = new Float32Array(src.length);
  blurPass(src, t1, w, h, r, true);
  blurPass(t1, t2, w, h, r, false);
  blurPass(t2, t1, w, h, r, true);
  blurPass(t1, t2, w, h, r, false);
  return t2;
}

export function computeStats(data: Uint8ClampedArray | Uint8Array, w: number, h: number): VariantStats {
  const n = w * h;
  if (!Number.isSafeInteger(w) || !Number.isSafeInteger(h) || w < 1 || h < 1 || data.length !== n * 4) {
    throw new RangeError('Expected an RGBA pixel buffer of the supplied dimensions.');
  }
  const luma = new Float32Array(n);
  const hist = new Uint32Array(256);

  let sumY = 0;
  let satSum = 0;
  let satCount = 0;
  let ringTotal = 0;
  let ringDark = 0;
  let ringLight = 0;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const o = i * 4;
      const r = data[o];
      const g = data[o + 1];
      const b = data[o + 2];

      // Brightness the way the eye weights the channels (values stay gamma-encoded, 0 to 1).
      const yv = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
      luma[i] = yv;
      sumY += yv;
      hist[Math.round(yv * 255)]++;

      const mx = Math.max(r, g, b);
      const mn = Math.min(r, g, b);
      if (mx >= 31) {
        satSum += (mx - mn) / mx;
        satCount++;
      }

      if (x < RING || x >= w - RING || y < RING || y >= h - RING) {
        const l = relLum(r, g, b);
        ringTotal++;
        if (contrastRatio(l, BG_DARK_L) < BLEND_RATIO) ringDark++;
        if (contrastRatio(l, BG_LIGHT_L) < BLEND_RATIO) ringLight++;
      }
    }
  }

  const range = (hst: Uint32Array, total: number) =>
    ((percentile(hst, total, 0.95) - percentile(hst, total, 0.05)) / 255) * 100;

  // Blurred copy for the "at a glance" measure.
  const blurred = boxBlur(luma, w, h, GLANCE_RADIUS);
  const bhist = new Uint32Array(256);
  for (let i = 0; i < n; i++) bhist[Math.min(255, Math.round(blurred[i] * 255))]++;

  // Edge strength (Sobel) across the image and inside the badge patch.
  const zx0 = Math.max(1, Math.floor(BADGE_ZONE.x0 * w));
  const zx1 = Math.min(w - 2, Math.ceil(BADGE_ZONE.x1 * w));
  const zy0 = Math.max(1, Math.floor(BADGE_ZONE.y0 * h));
  const zy1 = Math.min(h - 2, Math.ceil(BADGE_ZONE.y1 * h));
  let gAll = 0;
  let gAllN = 0;
  let gZone = 0;
  let gZoneN = 0;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const gx =
        -luma[i - w - 1] +
        luma[i - w + 1] -
        2 * luma[i - 1] +
        2 * luma[i + 1] -
        luma[i + w - 1] +
        luma[i + w + 1];
      const gy =
        -luma[i - w - 1] -
        2 * luma[i - w] -
        luma[i - w + 1] +
        luma[i + w - 1] +
        2 * luma[i + w] +
        luma[i + w + 1];
      const mag = Math.sqrt(gx * gx + gy * gy);
      gAll += mag;
      gAllN++;
      if (x >= zx0 && x <= zx1 && y >= zy0 && y <= zy1) {
        gZone += mag;
        gZoneN++;
      }
    }
  }
  const meanAll = gAllN ? gAll / gAllN : 0;
  const meanZone = gZoneN ? gZone / gZoneN : 0;

  return {
    brightness: (sumY / n) * 100,
    tonalRange: range(hist, n),
    glanceRange: range(bhist, n),
    saturation: satCount ? (satSum / satCount) * 100 : 0,
    edgeDark: (ringDark / ringTotal) * 100,
    edgeLight: (ringLight / ringTotal) * 100,
    badgeDetail: meanAll > 1e-4 ? meanZone / meanAll : 1,
  };
}
