(async () => {
  const app = document.querySelector('#search-app');
  const input = app.querySelector('#query');
  const form = input.form;
  const status = app.querySelector('#search-status');
  const results = app.querySelector('#search-results');
  const readQuery = () => new URLSearchParams(location.search).get('s') || '';

  input.value = readQuery();
  status.textContent = 'Loading search';
  input.focus();

  try {
    if (!app.dataset.index) throw new Error('Missing search index');
    const response = await fetch(app.dataset.index);
    if (!response.ok) throw new Error('Search index unavailable');

    const fuse = new Fuse(await response.json(), {
      keys: [
        { name: 'title', weight: 0.8 },
        { name: 'contents', weight: 0.5 },
        { name: 'tags', weight: 0.3 },
        { name: 'categories', weight: 0.3 }
      ]
    });

    const search = () => {
      const query = input.value.trim();
      const matches = query ? fuse.search(query) : [];
      results.replaceChildren();
      status.textContent = !query ? '' : matches.length ? `Results for “${query}”` : 'No results';

      for (const { item } of matches) {
        const article = document.createElement('article');
        const heading = document.createElement('h2');
        const link = document.createElement('a');
        const summary = document.createElement('p');
        link.href = item.url;
        link.textContent = item.title;
        summary.textContent = item.summary;
        heading.append(link);
        article.append(heading, summary);
        results.append(article);
      }
      if (query && typeof Mark === 'function') new Mark(results).mark(query);
    };

    let timer;
    input.addEventListener('input', () => {
      const url = new URL(location.href);
      if (input.value) url.searchParams.set('s', input.value);
      else url.searchParams.delete('s');
      history.replaceState(null, '', url);
      clearTimeout(timer);
      timer = setTimeout(search, 250);
    });
    form.addEventListener('submit', event => {
      event.preventDefault();
      clearTimeout(timer);
      search();
    });
    window.addEventListener('popstate', () => {
      input.value = readQuery();
      search();
    });
    search();
  } catch {
    status.textContent = 'Search is unavailable';
  }
})();
