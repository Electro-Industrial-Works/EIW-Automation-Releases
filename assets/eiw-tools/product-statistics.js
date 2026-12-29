(() => {
  const product = document.currentScript?.dataset.product;
  const origins = ['https://electro-industrial-works.github.io', 'https://eiwtools.com'];
  if (!product || window.top !== window || !origins.includes(location.origin)) return;
  const endpoint = 'https://eiw-simple-counters.tkgm99999.workers.dev/products/event';
  function send(metric) {
    void fetch(endpoint, {
      method: 'POST', body: JSON.stringify({ product, metric }), credentials: 'omit',
      referrerPolicy: 'no-referrer', keepalive: true, redirect: 'error',
    }).catch(() => {});
  }
  function click(event) {
    if (!event.isTrusted || event.button !== (event.type === 'click' ? 0 : 1)) return;
    const action = event.target.closest?.('a[data-product-stat]')?.dataset.productStat;
    if (action) send(action);
  }
  document.addEventListener('click', click, { capture: true, passive: true });
  document.addEventListener('auxclick', click, { capture: true, passive: true });
  send('view');
})();
