import { z } from 'zod';
import { VARIANT_IDS } from './metrics';

// Parse only the presentation contract. No URL from metadata, file names or
// generated copy becomes a link, image source or tool argument by accident.
const label = z.enum(['A', 'B', 'C']);
const text = z.string().min(1);
const notes = z.array(text).max(6);
const score = z.number().min(0).max(100);
const variant = z.object({
  label,
  variantRef: text.regex(/^var_[a-zA-Z0-9_-]{16,80}$/),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  croppedTo16x9: z.boolean(),
  belowHd: z.boolean(),
  stats: z.object({
    brightness: score,
    tonalRange: score,
    glanceRange: score,
    saturation: score,
    edgeDark: score,
    edgeLight: score,
    badgeDetail: z.number().nonnegative(),
  }),
});
export type Variant = z.infer<typeof variant>;
const finding = z.object({
  label,
  observation: text,
  hypothesis: text.nullable(),
  change: text,
  preserve: z.array(text).max(4),
  evidence: z.enum(['visible', 'measurement', 'brief_comparison']),
});
export const review = z
  .object({
    version: z.literal('1.0'),
    title: text.max(500).nullable(),
    titleOrigin: z.enum(['creator', 'youtube', 'missing']).optional(),
    variant: variant.optional(),
    variants: z.array(variant).min(2).max(3).optional(),
    warnings: notes,
    analysis: z.enum(['complete', 'measurements_only']).optional(),
    strengths: notes.default([]),
    findings: z.array(finding).max(3).default([]),
    nextTest: text.nullish(),
    recommendation: z.object({ label, reason: text, tradeoff: text }).nullish(),
  })
  .refine((data) => {
    if (!!data.variant === !!data.variants) return false;
    const items = data.variants ?? (data.variant ? [data.variant] : []);
    return (
      items.every((v, i) => v.label === VARIANT_IDS[i]) &&
      data.findings.every((f) => items.some((v) => v.label === f.label)) &&
      (!data.recommendation || data.variants?.some((v) => v.label === data.recommendation?.label)) &&
      (data.analysis === 'complete' ||
        (!data.findings.length && !data.strengths.length && !data.nextTest && !data.recommendation))
    );
  });
export type Review = z.infer<typeof review>;
export const file = z.object({
  file_id: text,
  download_url: text.regex(/^https:\/\/\S+$/),
  mime_type: z.string().optional(),
  file_name: z.string().optional(),
});
export type HostFile = z.infer<typeof file>;

const preview = z.object({
  label,
  dataUrl: text.max(54650).regex(/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/),
});
export const previews = z
  .array(preview)
  .max(3)
  .refine((items) => new Set(items.map((item) => item.label)).size === items.length);

export const videoUrl = /^https:\/\/www\.youtube\.com\/watch\?v=[a-zA-Z0-9_-]{11}$/;
export const auditUrl = /^https:\/\/beta\.base\.tube\/ai-thumbnails\/channel-audit\?audit=[1-9]\d*$/;
export const projectUrl =
  /^https:\/\/beta\.base\.tube\/ai-thumbnails\/projects\/[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const experiment = z.object({
  testRef: text.regex(/^test_[\w-]{12,56}$/),
  videoTitle: text.max(500),
  videoUrl: text.regex(videoUrl),
  observations: z.array(text).min(1).max(3),
  hypothesis: text,
  priority: z.number(),
  direction: text.max(3000),
  method: text,
});
export const audit = z
  .object({
    version: z.literal('1.0'),
    auditRef: text.regex(/^aud_[\w-]{20,56}$/),
    status: z.enum(['queued', 'running', 'completed', 'failed', 'expired', 'outcome_unknown']),
    retryAfterSeconds: z.number().int().min(1).max(3600).nullable(),
    failureCode: text.nullable(),
    report: z
      .object({
        mode: z.literal('public'),
        channelName: text,
        videosConsidered: z.number().int().nonnegative(),
        imagesInspected: z.number().int().nonnegative(),
        headline: text,
        tests: z.array(experiment).max(3),
        limitations: notes,
        auditUrl: text.regex(auditUrl),
      })
      .nullish(),
  })
  .refine((data) => !data.report || data.status === 'completed');
export type Audit = z.infer<typeof audit>;
export const project = z
  .object({
    version: z.literal('1.0'),
    private: z.literal(true),
    creditsCharged: z.literal(0),
    source: z.enum(['image', 'brief', 'experiment']),
    imageImported: z.boolean(),
    status: z.enum(['created', 'replayed']),
    projectUrl: text.regex(projectUrl),
    title: text,
    warnings: notes,
  })
  .refine((p) => (p.source === 'image') === p.imageImported);
export type Project = z.infer<typeof project>;
