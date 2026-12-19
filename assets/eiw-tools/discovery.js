const form = document.querySelector('#catalog-filter');
const list = document.querySelector('#catalog');
const status = document.querySelector('#catalog-status');
const recent = document.querySelector('#recent');
const entries = [...list.children];
const params = new URLSearchParams(location.search);

function normalize(value) {
  return value.toLowerCase().normalize('NFD').replace(/\p{Mark}/gu, '').replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, ' ').replace(/\bop amp\b/g, 'opamp')
    .replace(/\b(opamp|power|osc|filter|digital|amp|rw|plcw|t|et) (\d+)\b/g, '$1$2').trim();
}

const index = entries.map(entry => normalize(
  `${entry.textContent} ${entry.dataset.terms} ${entry.querySelector('a').getAttribute('href')}`
));

function filter() {
  const terms = normalize(form.elements.q.value).split(' ').filter(Boolean);
  const language = form.elements.language.value;
  const category = form.elements.category.value;
  recent.hidden = Boolean(terms.length || language || category);
  let count = 0;
  entries.forEach((entry, i) => {
    const found = (!language || entry.dataset.language === language) &&
      (!category || entry.dataset.category === category) &&
      terms.every(term => index[i].includes(term));
    entry.hidden = !found;
    if (found) count++;
  });
  status.textContent = count ? status.dataset.count.replace('{count}', count) : status.dataset.empty;
}

for (const name of ['q', 'language', 'category']) {
  const field = form.elements[name];
  const value = params.get(name);
  if (value && (field.tagName === 'INPUT' || [...field.options].some(option => option.value === value))) {
    field.value = value;
  }
}
form.hidden = false;
form.addEventListener('input', filter);
form.addEventListener('submit', event => {
  event.preventDefault();
  const search = new URLSearchParams(new FormData(form));
  for (const [key, value] of [...search]) if (!value) search.delete(key);
  history.replaceState(null, '', location.pathname + (search.size ? `?${search}` : ''));
  filter();
});
filter();
