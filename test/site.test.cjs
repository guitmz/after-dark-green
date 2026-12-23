const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { dirname, join } = require('node:path');
const { test } = require('node:test');
const { runInNewContext } = require('node:vm');

test('generated pages, search, RSS and CSP agree', () => {
  const temp = mkdtempSync(join(tmpdir(), 'after-dark-green-site-'));
  try {
    const output = join(temp, 'public');
    const content = join(temp, 'content', 'post');
    mkdirSync(content, { recursive: true });
    const config = `baseURL = "https://example.org/blog/"
title = "Example blog"
theme = "after-dark-green"
[pagination]
pagerSize = 1
[outputs]
home = ["HTML", "RSS", "JSON"]
[params]
`;
    const configPath = join(temp, 'hugo.toml');
    writeFileSync(configPath, config);
    writeFileSync(join(content, 'first.md'), `+++
title = "First & newest"
date = 2020-01-01
publishDate = 2020-02-01
tags = ["example"]
+++
[Second post](../second/)

<!--more-->

Full article content.
`);
    writeFileSync(join(content, 'second.md'), '+++\ntitle = "Second"\ndate = 2019-01-01\n+++\nSecond post.');
    writeFileSync(join(content, 'unlisted.md'), '+++\ntitle = "Unlisted"\ndate = 2018-01-01\nnoindex = true\n+++\nUnlisted post.');
    const build = () => execFileSync('hugo', ['--source', temp, '--themesDir', dirname(process.cwd()),
      '--destination', output, '--cacheDir', join(temp, 'cache'), '--noBuildLock'], {
      env: { ...process.env, HUGO_RESOURCEDIR: join(temp, 'resources') },
      stdio: ['ignore', 'ignore', 'inherit']
    });
    const read = path => readFileSync(join(output, path), 'utf8');
    build();

    const home = read('index.html');
    assert.equal((home.match(/<article itemprop="citation"/g) || []).length, 1);
    assert.match(home, /href="\/blog\/post\/second\/"/);
    assert.match(read('page/2/index.html'), /rel="canonical" href="https:\/\/example\.org\/blog\/page\/2\/"/);
    assert.match(read('post/page/2/index.html'), /rel="canonical" href="https:\/\/example\.org\/blog\/post\/page\/2\/"/);
    assert.match(read('tags/example/index.html'), /name="robots" content="noindex"/);
    assert.match(read('post/unlisted/index.html'), /name="robots" content="noindex"/);
    assert.deepEqual(JSON.parse(read('index.json')).map(item => item.title).sort(), ['First & newest', 'Second']);

    const rss = read('index.xml');
    assert.match(rss, /<title>First &amp; newest<\/title>/);
    assert.match(rss, /<pubDate>Sat, 01 Feb 2020 00:00:00 UT<\/pubDate>/);
    assert.match(rss, /<content:encoded>[\s\S]*Full article content\./);

    const csp = home.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1].replace(/&#39;/g, "'");
    assert.match(csp, /script-src 'self';/);
    assert.doesNotMatch(csp, /unsafe-eval|script-src[^;]*unsafe-inline/);
    assert.match(read('404.html'), /Content-Security-Policy/);
    runInNewContext(readFileSync('assets/js/404.js', 'utf8'), { matchMedia: () => ({ matches: true }) });

    writeFileSync(configPath, config + 'noindex_kinds = ["page"]\n');
    build();
    assert.match(read('post/first/index.html'), /name="robots" content="noindex"/);
    assert.deepEqual(JSON.parse(read('index.json')), []);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
});
