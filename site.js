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
  for (const toggle of toggles) toggle.addEventListener('click', () => setLanguage(toggle.dataset.language));
  setLanguage(new URLSearchParams(location.search).get('lang') === 'en' ? 'en' : 'vi');
})();
