// Synthetic host messages for browser checks only. The build entry never imports this file.
export const auditRef = 'aud_xxxxxxxxxxxxxxxxxxxxxxxx';
const testRef = 'test_tttttttttttttttttttt';
export const youtube = 'https://www.youtube.com/watch?v=zzFiction01';
export const projectUrl =
  'https://beta.base.tube/ai-thumbnails/projects/68e70631-b343-47e7-9e45-257944bd2056';
const title = 'Ce café à 2 € bat-il le café à 20 € ?';
const stats = {
  brightness: 59,
  tonalRange: 72,
  glanceRange: 29,
  saturation: 60,
  edgeDark: 6,
  edgeLight: 9,
  badgeDetail: 2.1,
};
const labels = ['A', 'B', 'C'];
export const variants = labels.map((label) => ({
  label,
  variantRef: 'var_' + label.repeat(24),
  width: 1280,
  height: 720,
  croppedTo16x9: false,
  belowHd: false,
  stats,
}));
export const images = labels.map((label) => ({
  file_id: 'file_fake_' + label,
  download_url: 'https://files.example.invalid/' + label + '.png',
  mime_type: 'image/png',
}));
const finding = {
  label: 'A',
  category: 'readability',
  evidence: 'visible',
  observation: 'Le texte occupe tout le haut de l’image.',
  hypothesis: 'En petit, les deux prix pourraient se confondre.',
  change: 'Séparer les prix et les placer au-dessus de chaque tasse.',
  preserve: ['les deux tasses'],
};
const analysis = {
  version: '1.0',
  title,
  warnings: [],
  analysis: 'complete',
  strengths: ['Les tasses se détachent du fond.'],
  findings: [finding],
  nextTest: 'Comparer deux placements du même texte.',
};
export const compare = {
  ...analysis,
  variants,
  recommendation: {
    label: 'B',
    reason: 'On voit tout de suite le prix de chaque tasse.',
    tradeoff: 'La durée masque le bas du prix de droite.',
  },
};
export const single = { ...analysis, variant: variants[0], titleOrigin: 'creator' };
export const queued = { version: '1.0', auditRef, status: 'queued', retryAfterSeconds: 5, failureCode: null };
export const completed = {
  ...queued,
  status: 'completed',
  retryAfterSeconds: null,
  report: {
    channelName: 'Café du jour',
    mode: 'public',
    videosConsidered: 16,
    imagesInspected: 12,
    headline: 'Le texte des comparatifs se lit difficilement en petit.',
    tests: [
      {
        testRef,
        videoTitle: title,
        videoUrl: youtube,
        observations: [finding.observation],
        hypothesis: finding.hypothesis,
        priority: 1,
        direction: finding.change,
        method: analysis.nextTest,
      },
    ],
    limitations: ['Les données publiques ne permettent pas d’établir le CTR.'],
    auditUrl: 'https://beta.base.tube/ai-thumbnails/channel-audit?audit=12345',
  },
};
export const saved = {
  version: '1.0',
  private: true,
  title,
  creditsCharged: 0,
  source: 'image',
  imageImported: true,
  status: 'created',
  projectUrl,
  warnings: [],
};
export const result = (structuredContent, meta = {}) => ({
  structuredContent,
  content: [{ type: 'text', text: 'fixture' }],
  _meta: meta,
});
export const failure = (code) => ({ isError: true, content: [{ type: 'text', text: code }] });
