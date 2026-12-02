(function (window, document, undefined) {
  'use strict';
  const isOnlineHelp = document.URL.includes('localhost:1414');
  if (!isOnlineHelp) return;
  if (!document.location.search) return;
  const params = new URLSearchParams(location.search);
  const values = {
    address: params.get('address') || '',
    server: params.get('server') || '',
    pool: params.get('pool') || '',
    poolpass: params.get('poolpass') || 'x'
  };
  document.querySelectorAll('.js-toshow code, .js-showadvanced code').forEach(code => {
    const walker = document.createTreeWalker(code, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const text = walker.currentNode;
      text.data = text.data.replace(/\$(address|server|poolpass|pool)\b/g, (_, key) =>
        JSON.stringify(values[key]).slice(1, -1)
      );
    }
  });
  document.getElementById('print-config')?.addEventListener('click', () => window.print());
  document.querySelectorAll('.js-tohide').forEach(el => el.style.display = 'none');
  document.querySelectorAll('.js-toshow').forEach(el => el.style.display = 'block');
  if (values.server) {
    document.querySelectorAll('.js-showadvanced').forEach(el => el.style.display = 'block');
    document.querySelectorAll('.js-hideadvanced').forEach(el => el.style.display = 'none');
  }
  window.history.replaceState({}, '', location.pathname);
})(window, document);
