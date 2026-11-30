(() => {
  const toggles = [...document.querySelectorAll('[data-language]')];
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
