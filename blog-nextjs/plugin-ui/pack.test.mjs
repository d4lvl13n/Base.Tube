import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import { extract } from 'tar-stream';

test('P01 • exact UI archive inventory, standalone HTML, no fixtures or absolute paths', async () => {
  const arc = 'plugin-ui/dist/basetube-ui-v1.tar.gz';
  const file = await readFile(arc);
  assert.equal(
    (await readFile(arc + '.sha256', 'utf8')).trim(),
    createHash('sha256').update(file).digest('hex') + '  basetube-ui-v1.tar.gz',
  );
  const files = [];
  const tar = extract();
  tar.end(gunzipSync(file));
  for await (const entry of tar) {
    const { name, type, mtime } = entry.header;
    files.push(name);
    assert.equal(type, 'file');
    assert.equal(mtime.getTime(), 0);
    const chunks = [];
    for await (const chunk of entry) chunks.push(chunk);
    const content = Buffer.concat(chunks).toString('utf8');
    assert.equal(content, await readFile('plugin-ui/dist/' + name, 'utf8'));
    assert.doesNotMatch(
      content,
      /files\.example\.invalid|host\.example\.invalid|file_fake_|\/Users\/|\/home\/runner\/work\//,
    );
    if (name.endsWith('.html')) {
      assert.match(content, /^<!doctype html>/);
      // React includes the literal "<script>" inside its JS. Count closing tags
      // here, then assert document.scripts.length on the parsed DOM in Playwright.
      assert.match(content, /<main><\/main><script>/);
      assert.equal(content.match(/<\/script>/g)?.length, 1);
      assert.doesNotMatch(content, /<script\s+src=|<link\s+rel=|<iframe\s/);
      assert.match(content, /ui\/initialize/);
    }
  }
  assert.deepEqual(files, [
    'metrics.cjs',
    'thumbnail-v1.html',
    'compare-v1.html',
    'audit-v1.html',
    'project-v1.html',
    'generation-v1.html',
  ]);
});
