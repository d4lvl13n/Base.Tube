import { z } from 'zod';
import { projectUrl } from './contracts';

const id = z.string().regex(/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/);
const cost = z.number().int().nonnegative();
const label = z.enum(['A', 'B', 'C']);
const line = z.object({
  label,
  status: z.enum([
    'quoted',
    'queued',
    'preparing',
    'dispatching',
    'finalizing',
    'outcome_unknown',
    'succeeded',
    'failed',
  ]),
  versionId: id.optional(),
  quotedCredits: cost,
  capturedCredits: cost,
});

export const generation = z
  .object({
    version: z.literal('1.0'),
    operationId: id,
    projectId: id,
    projectUrl: z.string().regex(projectUrl),
    title: z.string().max(500),
    action: z.enum(['generate', 'edit']),
    status: z.enum(['quoted', 'expired', 'running', 'succeeded', 'partial', 'failed']),
    count: z.number().int().min(1).max(3),
    quality: z.enum(['standard', 'high']).optional(),
    instruction: z.string().max(3000).optional(),
    versionId: id.optional(),
    direction: z.string().max(3000).optional(),
    quotedCredits: cost,
    availableCredits: cost,
    reservedCredits: cost,
    capturedCredits: cost,
    releasedCredits: cost,
    expiresAt: z.string().refine((value) => Number.isFinite(Date.parse(value))),
    retryAfterSeconds: z.number().int().min(1).max(3600).optional(),
    items: z.array(line).min(1).max(3),
    warnings: z.array(z.string().max(1000)).max(20),
  })
  .refine(
    (value) =>
      value.projectUrl.endsWith('/' + value.projectId) &&
      value.items.length === value.count &&
      value.items.every((item, i) => item.label === 'ABC'[i]) &&
      value.items.reduce((sum, item) => sum + item.quotedCredits, 0) === value.quotedCredits &&
      (value.status !== 'quoted' ||
        (value.items.every((item) => item.status === 'quoted' && !item.capturedCredits) &&
          !value.capturedCredits &&
          !value.reservedCredits &&
          (value.action === 'generate' ||
            (value.count === 1 && !!value.instruction?.trim() && !!value.versionId)))),
  );
export type Operation = z.infer<typeof generation>;
export type Frame = { value: Operation; previews: Partial<Record<'A' | 'B' | 'C', string>> };

const picture = z
  .string()
  .max(400_000)
  .regex(/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/);
const preview = picture.optional().catch(undefined);
const images = z.object({ A: preview, B: preview, C: preview });

export function readFrame(data: unknown, meta?: Record<string, unknown>): Frame | undefined {
  const parsed = generation.safeParse(data);
  if (!parsed.success) return;
  return { value: parsed.data, previews: images.safeParse(meta?.previews).data ?? {} };
}

const exported = z.object({
  version: z.literal('1.0'),
  versionId: id,
  filename: z
    .string()
    .max(200)
    .regex(/^[A-Za-z0-9_-]+\.(?:jpg|jpeg|png)$/i),
  mimeType: z.enum(['image/jpeg', 'image/png']),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  bytes: z
    .number()
    .int()
    .positive()
    .max(2 * 1024 * 1024),
  creditsCharged: z.literal(0),
});
export type Download = z.infer<typeof exported> & { url: string };

export function readExport(data: unknown, meta?: Record<string, unknown>): Download | undefined {
  const parsed = exported.safeParse(data);
  const url = meta?.exportDataUrl;
  if (!parsed.success || typeof url !== 'string') return;
  const { mimeType, bytes, filename } = parsed.data;
  const prefix = 'data:' + mimeType + ';base64,';
  if (!url.startsWith(prefix) || url.length !== prefix.length + 4 * Math.ceil(bytes / 3)) return;
  if (filename.toLowerCase().endsWith('.png') !== (mimeType === 'image/png')) return;
  const encoded = url.slice(prefix.length);
  if (
    !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded) ||
    (encoded.length * 3) / 4 - (encoded.endsWith('==') ? 2 : encoded.endsWith('=') ? 1 : 0) !== bytes
  )
    return;
  return { ...parsed.data, url };
}

const composition = z.object({
  version: z.literal('1.0'),
  projectId: id,
  projectUrl: z.string().regex(projectUrl),
  creditsCharged: z.literal(0),
  outputs: z.array(z.object({ versionId: id, assetId: id })).min(1).max(3),
}).refine(value => value.projectUrl.endsWith('/' + value.projectId));

export function readComposition(result: unknown, meta: Record<string, unknown>) {
  const value = composition.safeParse(result);
  if (!value.success) return;
  const previews = z.array(picture).length(value.data.outputs.length).safeParse(meta.previews);
  return { ...value.data, previews: previews.success ? previews.data : [] };
}
