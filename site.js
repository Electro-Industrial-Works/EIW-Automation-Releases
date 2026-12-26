(() => {
  const toggles = [...document.querySelectorAll('[data-language]')];
  if (!toggles.length) return;
  const swap = (attribute, property) => {
    for (const element of document.querySelectorAll(`[data-en-${attribute}]`)) {
      const original = element.getAttribute(attribute);
      const english = element.getAttribute(`data-en-${attribute}`);
      element.dataset[`${property}Vi`] = original;
      element.dataset[`${property}En`] = english;
    }
  };
  for (const attribute of ['href', 'src', 'alt']) swap(attribute, attribute);
  const setLanguage = language => {
    document.documentElement.lang = language;
    for (const toggle of toggles) toggle.setAttribute('aria-pressed', String(toggle.dataset.language === language));
    for (const attribute of ['href', 'src', 'alt']) {
      for (const element of document.querySelectorAll(`[data-en-${attribute}]`)) {
        const value = element.dataset[attribute + (language === 'en' ? 'En' : 'Vi')];
        if (element.getAttribute(attribute) !== value) element.setAttribute(attribute, value);
      }
    }
  };
  const home = document.body.classList.contains('home');
  const staticEnglish = document.documentElement.lang === 'en';
  for (const toggle of toggles) {
    toggle.addEventListener('click', () => {
      if (!home) {
        setLanguage(toggle.dataset.language);
        return;
      }
      const route = toggle.dataset.language === 'en' ? './en/' : './';
      if ((staticEnglish ? 'en' : 'vi') !== toggle.dataset.language || document.documentElement.lang !== toggle.dataset.language) {
        location.assign(route + location.hash);
      }
    });
  }
  setLanguage(staticEnglish || new URLSearchParams(location.search).get('lang') === 'en' ? 'en' : 'vi');
})();

(() => {
  const page = document.body.dataset.counterPage;
  const siteOrigins = ['https://electro-industrial-works.github.io', 'https://eiwtools.com'];
  if (!page || window.top !== window || !siteOrigins.includes(location.origin)) return;

  const endpoint = 'https://eiw-simple-counters.tkgm99999.workers.dev/kh-10/event';
  const utmKeys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content'];
  // Keep this bounded list in sync with the Worker. These are public campaign labels.
  const allowedGroups = [
    'hoilaptrinhplc', 'dieukhien', '365evn', 'plc_electrical_electronics',
    'plcprogramming2017', 'industrial_automation', 'codesys_plc',
  ];
  const storageKey = 'eiw-campaign-group';
  const params = new URLSearchParams(location.search);
  const normalize = value => value && value.length <= 32 ? value.trim().toLowerCase() : '';
  const [source, medium, campaign, content] = utmKeys.map(key => normalize(params.get(key)));
  let group = '';
  if (source === 'facebook' && medium === 'group' && campaign === 'eiw_launch' && allowedGroups.includes(content)) {
    group = content;
  }
  try {
    const fromSite = document.referrer && new URL(document.referrer).origin === location.origin;
    const reload = performance.getEntriesByType('navigation')[0]?.type === 'reload';
    if (!utmKeys.some(key => params.has(key)) && (fromSite || reload)) {
      const previous = sessionStorage.getItem(storageKey);
      if (allowedGroups.includes(previous)) group = previous;
    }
    if (group) sessionStorage.setItem(storageKey, group);
    else sessionStorage.removeItem(storageKey);
  } catch {
    // Storage is optional. A valid tagged URL still works when storage is blocked.
  }

  const attribution = group ? {
    utm_source: 'facebook', utm_medium: 'group', utm_campaign: 'eiw_launch', utm_content: group,
  } : {};

  function count(metric) {
    void fetch(endpoint, {
      method: 'POST',
      body: JSON.stringify({ metric, page, ...attribution }),
      mode: 'cors',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      keepalive: true,
      redirect: 'error',
    }).catch(() => {});
  }

  function countClick(event) {
    if (!event.isTrusted || event.button !== (event.type === 'click' ? 0 : 1)) return;
    const metric = event.target.closest?.('a[data-counter-click]')?.dataset.counterClick;
    if (metric) count(metric);
  }

  document.addEventListener('click', countClick, { capture: true, passive: true });
  document.addEventListener('auxclick', countClick, { capture: true, passive: true });
  count('landing_page_view');
})();

(() => {
  const download = document.getElementById('plcwork-download');
  const metric = document.getElementById('plcwork-downloads');
  if (!download || !metric) return;

  const endpoint = 'https://api.github.com/repos/Electro-Industrial-Works/EIW-Automation-Releases/releases/tags/PLCWork-v2.4.0';
  fetch(endpoint, { credentials: 'omit', referrerPolicy: 'no-referrer' })
    .then(response => response.ok ? response.json() : null)
    .then(release => {
      const setup = release?.assets?.find(asset => asset.browser_download_url === download.href);
      if (!Number.isSafeInteger(setup?.download_count) || setup.download_count < 0) return;
      metric.querySelector('[data-download-count]').textContent = String(setup.download_count);
      metric.hidden = false;
    })
    .catch(() => {});
})();
