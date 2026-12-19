import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { build } from 'esbuild';
import { gzipSync } from 'fflate';
import { pack } from 'tar-stream';

const dir = 'plugin-ui/dist';
const output = 'basetube-ui-v1.tar.gz';
await mkdir(dir, { recursive: true });
const compile = async (entry, opts) => {
  const built = await build({
    entryPoints: ['plugin-ui/' + entry],
    minify: true,
    legalComments: 'inline',
    write: false,
    bundle: true,
    target: 'es2022',
    charset: 'utf8',
    ...opts,
  });
  return built.outputFiles[0].text;
};
const metrics = await compile('metrics.ts', { platform: 'node', format: 'cjs' });
const css = await compile('card.css', {});
const generationCss = await compile('generation.css', {});
const source = { 'metrics.cjs': metrics };
for (const name of ['thumbnail', 'compare', 'audit', 'project', 'generation']) {
  const js = await compile('entry.tsx', {
    platform: 'browser',
    format: 'iife',
    jsx: 'automatic',
    // No Zod diagnostics are shown to creators. Keep only the SDK's default
    // locale import and skip the optional locale registry (over 150 KB per card).
    plugins: [
      {
        name: 'lean-locale-registry',
        setup(ctx) {
          ctx.onResolve({ filter: /locales\/index\.js$/ }, (args) => {
            if (/[/\\]zod[/\\]v4[/\\]/.test(args.importer))
              return { path: args.path, namespace: 'builtin-locale' };
          });
          ctx.onLoad({ filter: /.*/, namespace: 'builtin-locale' }, () => ({ contents: 'export {}' }));
        },
      },
    ],
    define: { 'process.env.NODE_ENV': '"production"', CARD: JSON.stringify(name) },
  });
  const html =
    '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Base.Tube</title><style>' +
    (name === 'generation' ? css + generationCss : css).replace(/<\/style/gi, '<\\/style') +
    '</style></head><body><main></main><script>' +
    js.replace(/<\/script/gi, '<\\/script') +
    '</script></body></html>';
  source[name + '-v1.html'] = html;
}

// Stable order, permissions, UTC epoch and pure JS compression across CI and workstations.
const tar = pack();
const bytes = (async () => {
  const parts = [];
  for await (const data of tar) parts.push(data);
  return Buffer.concat(parts);
})();
for (const [name, data] of Object.entries(source)) {
  await writeFile(dir + '/' + name, data);
  tar.entry({ name, mtime: new Date(0), uid: 0, gid: 0, mode: 0o644 }, data);
}
tar.finalize();
const compressed = gzipSync(await bytes, { level: 9, mtime: 0 });
await writeFile(dir + '/' + output, compressed);
const digest = createHash('sha256')
  .update(await readFile(dir + '/' + output))
  .digest('hex');
await writeFile(dir + '/' + output + '.sha256', digest + '  ' + output + '\n');
console.log(output, digest);
