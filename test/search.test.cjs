const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { mkdtempSync, readFileSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { test } = require('node:test');
const { runInNewContext } = require('node:vm');

test('search finds a docs page under the site path', async () => {
  const temp = mkdtempSync(join(tmpdir(), 'after-dark-green-'));
  try {
    const output = join(temp, 'public');
    const base = 'https://example.org/blog/';
    execFileSync('hugo', ['--source', 'docs', '--destination', output,
      '--cacheDir', join(temp, 'cache'),
      '--baseURL', base, '--noBuildLock'], {
      env: { ...process.env, HUGO_RESOURCEDIR: join(temp, 'resources') },
      stdio: ['ignore', 'ignore', 'inherit']
    });

    const html = readFileSync(join(output, 'search/index.html'), 'utf8');
    const tagPage = readFileSync(join(output, 'tags/graphics/index.html'), 'utf8');
    assert.match(tagPage, /href="\/blog\/feature\/custom-layouts\/?"/);
    assert.doesNotMatch(tagPage, /href="\.\.\/custom-layouts"/);
    const [, index] = html.match(/data-index="([^"]+)"/);
    assert.equal(index, '/blog/index.json');
    const [, fusePath] = html.match(/src="([^"]*\/fuse\.min\.[^"]+\.js)"/);
    const [, searchPath] = html.match(/src="([^"]*\/search\.[^"]+\.js)"/);
    const published = path => readFileSync(join(output, path.slice('/blog/'.length)), 'utf8');

    const element = () => ({
      children: [],
      append(...children) { this.children.push(...children); },
      replaceChildren() { this.children = []; },
      addEventListener() {},
      focus() {}
    });
    const input = { ...element(), form: element() };
    const status = element();
    const results = element();
    const nodes = { '#query': input, '#search-status': status, '#search-results': results };
    const app = { dataset: { index }, querySelector: key => nodes[key] };
    const context = {
      document: { querySelector: () => app, createElement: element },
      window: element(),
      URLSearchParams,
      location: new URL('search/?s=Fuzzy+Search', base),
      fetch: async path => {
        assert.equal(path, index);
        return { ok: true, json: async () => JSON.parse(published(path)) };
      }
    };
    runInNewContext(published(fusePath), context);
    const search = published(searchPath);
    await runInNewContext(search, context);
    assert.ok(results.children.some(article =>
      article.children[0].children[0].href === '/blog/feature/fuzzy-search/'
    ), status.textContent);

    for (const [query, expected] of [['s=C%2B%2B', 'C++'], ['tags=green', ''], ['s=%', '%']]) {
      context.location.search = query;
      await runInNewContext(search, context);
      assert.equal(input.value, expected);
    }
    context.fetch = async () => ({ ok: false });
    await runInNewContext(search, context);
    assert.equal(status.textContent, 'Search is unavailable');
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
});
